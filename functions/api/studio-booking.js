const bookingSources = new Set(['book-experience', 'our-offers']);
export const dateOnly = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value ? value : '';
};
export const isWorkshopTier = value => ['', 'essential', 'signature', 'ceremony'].includes(value);
export const isWorkshopTime = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
export const hasPreferredTime = data => data.preferredTime != null && data.preferredTime !== '';
const trim = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const failed = code => ({ status: 'failed', code });

// Labels can change in the CMS, but a named workshop must never be checked
// against a different duration or the more flexible "Help me choose" tier.
function matchesWorkshop(tier, name) {
  if (!isWorkshopTier(tier) || typeof name !== 'string' || !name.trim() || name.length > 100) return false;
  const label = name.trim().toLowerCase();
  if (label === 'help me choose') return tier === '';
  const known = label.match(/\b(?:essential|signature|ceremony)\b/g) || [];
  return tier !== '' && known.every(key => key === tier);
}

// Resolve once before delivery so a retry and a later receipt import use the same key.
export function studioSubmissionId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{7,99}$/.test(value)
    ? value : crypto.randomUUID();
}

export function studioDestination(env) {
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
async function deliver(target, send, body, preferredTime, expects={}) {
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
      if (preferredTime && response.status === 409) {
        const reason = await response.json().catch(() => null);
        if (reason?.code === 'slot_unavailable') return failed('slot_unavailable');
      }
      if ([401, 403].includes(response.status)) return failed('authentication');
      if ([404, 405].includes(response.status)) return failed('route');
      if ([409, 429].includes(response.status)) return failed('busy');
      if (response.status >= 500) return failed('unavailable');
      return failed('rejected');
    }
    const result = await response.json().catch(() => null);
    if (readOnly) return result?.status === 'ready' ? { status: 'ready' } : failed('unexpected_response');
    if (result?.status === 'received' && typeof result.id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(result.id)) {
      // A date-only version of the upstream service also returns "received".
      // A timed request needs explicit acknowledgement of the same start.
      if (preferredTime && result.preferredTime !== preferredTime) return failed('unexpected_response');
      if (expects.design && result.designReceived !== true) return failed('unexpected_response');
      if (expects.commission && result.kind !== 'commission') return failed('unexpected_response');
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
  const target = studioDestination(env);
  return target.status ? target : deliver(target, send);
}

export async function sendBookingToStudio(env, data, send = fetch) {
  const timed = hasPreferredTime(data);
  const commission=data.source==='custom-jewellery' && data.kind==='commission';
  if (commission && (timed || data.preferredDate || data.tier || data.makers)) return failed('invalid_slot');
  if (data.design && data.designConsent!==true) return failed('rejected');
  if (!commission && !bookingSources.has(data.source)) return timed ? failed('invalid_slot') : { status: 'not-a-booking' };
  if (timed && (!isWorkshopTime(data.preferredTime) || !dateOnly(data.preferredDate) ||
      !matchesWorkshop(data.tier, data.packageName) || ![1, 2, 3, '1', '2', '3'].includes(data.makers))) {
    return failed('invalid_slot');
  }
  if (timed && (data.name?.length > 100 || data.email?.length > 150 || data.phone?.length > 50)) {
    return failed('rejected');
  }
  const target = studioDestination(env);
  if (target.status) return target;
  const rawDate = trim(data.preferredDate, 32);
  const preferredDate = dateOnly(rawDate);
  const rawMakers = String(data.makers ?? '').trim();
  const people = /^(?:[1-9]|1[0-9]|20)$/.test(rawMakers) ? Number(rawMakers) : null;
  const payload = {
    idempotencyKey: studioSubmissionId(data.submissionId),
    name: trim(data.name, 100), email: trim(data.email, 150), phone: trim(data.phone, 50),
    packageName: trim(data.packageName, 100),
    ...(commission ? {kind:'commission'} : {preferredDate, people}),
    ...(data.design ? {design:data.design,designConsent:true} : {}),
    ...(timed ? { preferredTime: data.preferredTime, tier: data.tier } : {}),
    notes: [rawDate && !preferredDate ? 'Preferred date needs review: ' + rawDate : '', trim(data.message, 3000)]
      .filter(Boolean).join('\n\n').slice(0, 3000),
  };
  const body = JSON.stringify(payload);
  const expects={design:!!data.design,commission};
  const result = await deliver(target, send, body, payload.preferredTime, expects);
  return ['busy', 'unavailable', 'timeout', 'connection', 'unexpected_response'].includes(result.code)
    ? deliver(target, send, body, payload.preferredTime, expects) : result;
}
