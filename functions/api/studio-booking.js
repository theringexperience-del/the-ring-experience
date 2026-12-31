const bookingSources = new Set(['book-experience', 'our-offers']);
const dateOnly = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value ? value : '';
};
const trim = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const failed = code => ({ status: 'failed', code });

// Resolve once before delivery so a retry and a later receipt import use the same key.
export function studioSubmissionId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{7,99}$/.test(value)
    ? value : crypto.randomUUID();
}

function destination(env) {
  const url = env.STUDIO_WEBSITE_INTAKE_URL;
  const token = env.STUDIO_WEBSITE_INTAKE_TOKEN;
  if (!url && !token) return { status: 'disabled' };
  if (typeof token !== 'string' || token.length < 32 || token.length > 256 || /\s/.test(token)) return failed('configuration');
  let target;
  try { target = new URL(url); } catch { return failed('configuration'); }
  if (target.protocol !== 'https:' || target.pathname !== '/api/integrations/website-requests' ||
      target.search || target.hash || target.username || target.password) return failed('configuration');
  return { href: target.href, authorization: 'Bearer ' + token };
}

// No provider bodies, headers, addresses or exception text leave the relay.
async function deliver(target, send, body) {
  const readOnly = body === undefined;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const headers = { Authorization: target.authorization, Accept: 'application/json' };
    if (!readOnly) headers['Content-Type'] = 'application/json';
    // Workers rejects redirect: 'error' before sending. Inspect the first
    // response ourselves and never forward credentials to a redirect.
    const response = await send(target.href, {
      method: readOnly ? 'GET' : 'POST', headers, redirect: 'manual',
      signal: controller.signal, ...(readOnly ? {} : { body }),
    });
    if (response.status >= 300 && response.status < 400) return failed('route');
    if (!response.ok) {
      if ([401, 403].includes(response.status)) return failed('authentication');
      if ([404, 405].includes(response.status)) return failed('route');
      if ([409, 429].includes(response.status)) return failed('busy');
      if (response.status >= 500) return failed('unavailable');
      return failed('rejected');
    }
    const result = await response.json().catch(() => null);
    if (readOnly) return result?.status === 'ready' ? { status: 'ready' } : failed('unexpected_response');
    if (result?.status === 'received' && typeof result.id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(result.id)) {
      return { status: 'synced', id: result.id };
    }
    return failed('unexpected_response');
  } catch (error) {
    return failed(['TimeoutError', 'AbortError'].includes(error?.name) ? 'timeout' : 'connection');
  } finally {
    clearTimeout(timer);
  }
}

// Server-side helper only. No Pages handler, submitted lead or workspace write.
export async function checkStudioHealth(env, send = fetch) {
  const target = destination(env);
  return target.status ? target : deliver(target, send);
}

export async function sendBookingToStudio(env, data, send = fetch) {
  if (!bookingSources.has(data.source)) return { status: 'not-a-booking' };
  const target = destination(env);
  if (target.status) return target;
  const rawDate = trim(data.preferredDate, 32);
  const preferredDate = dateOnly(rawDate);
  const rawMakers = String(data.makers ?? '').trim();
  const people = /^(?:[1-9]|1[0-9]|20)$/.test(rawMakers) ? Number(rawMakers) : null;
  const payload = {
    idempotencyKey: studioSubmissionId(data.submissionId),
    name: trim(data.name, 100), email: trim(data.email, 150), phone: trim(data.phone, 50),
    packageName: trim(data.packageName, 100), preferredDate, people,
    notes: [rawDate && !preferredDate ? 'Preferred date needs review: ' + rawDate : '', trim(data.message, 3000)]
      .filter(Boolean).join('\n\n').slice(0, 3000),
  };
  const body = JSON.stringify(payload);
  const result = await deliver(target, send, body);
  return ['busy', 'unavailable', 'timeout', 'connection', 'unexpected_response'].includes(result.code)
    ? deliver(target, send, body) : result;
}
