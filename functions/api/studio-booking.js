const bookingSources = new Set(['book-experience', 'our-offers']);
const dateOnly = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value ? value : '';
};
const trim = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';

export async function sendBookingToStudio(env, data, send = fetch) {
  if (!bookingSources.has(data.source)) return { status: 'not-a-booking' };
  if (!env.STUDIO_WEBSITE_INTAKE_URL && !env.STUDIO_WEBSITE_INTAKE_TOKEN) return { status: 'disabled' };
  let url;
  try { url = new URL(env.STUDIO_WEBSITE_INTAKE_URL); } catch { return { status: 'failed' }; }
  if (url.protocol !== 'https:' || url.pathname !== '/api/integrations/website-requests' || url.search ||
      url.hash || url.username || url.password || !env.STUDIO_WEBSITE_INTAKE_TOKEN) return { status: 'failed' };
  const rawDate = trim(data.preferredDate, 32);
  const preferredDate = dateOnly(rawDate);
  const rawMakers = String(data.makers ?? '').trim();
  const people = /^(?:[1-9]|1[0-9]|20)$/.test(rawMakers) ? Number(rawMakers) : null;
  const payload = {
    idempotencyKey: typeof data.submissionId === 'string' && /^[a-zA-Z0-9_-]{8,100}$/.test(data.submissionId)
      ? data.submissionId : crypto.randomUUID(),
    name: trim(data.name, 100), email: trim(data.email, 150), phone: trim(data.phone, 50),
    packageName: trim(data.packageName, 100), preferredDate, people,
    notes: [rawDate && !preferredDate ? 'Preferred date needs review: ' + rawDate : '', trim(data.message, 3000)]
      .filter(Boolean).join('\n\n').slice(0, 3000),
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await send(url.href, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(2400),
        headers: { 'Authorization': 'Bearer ' + env.STUDIO_WEBSITE_INTAKE_TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload) });
      if (response.ok) {
        const result = await response.json();
        if (result?.id && result.status === 'received') return { status: 'synced', id: result.id };
        return { status: 'failed' };
      }
      if (![409, 429, 500, 502, 503, 504].includes(response.status)) return { status: 'failed' };
    } catch { /* The same submission ID is safe to retry if the first response was lost. */ }
  }
  return { status: 'failed' };
}
