import { dateOnly, isWorkshopTier, isWorkshopTime, studioDestination } from './studio-booking.js';

const ZONE = 'Asia/Colombo';
const DAY = 86_400_000;
const colomboClock = () => Date.now() + 330 * 60_000;
const isoDay = ms => new Date(ms).toISOString().slice(0, 10);

// Month summaries can be cached briefly. Session starts depend on the latest
// calendar and current local time, and are checked again on submission.
function reply(data, status = 200) {
  return Response.json(data, { status, headers: {
    'Cache-Control': status === 200 && data.days ? 'public, max-age=15, s-maxage=45' : 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
  } });
}

export async function onRequestGet({ request, env }, send = fetch) {
  const query = new URL(request.url).searchParams;
  const month = query.get('month');
  const date = query.get('date');
  const tier = query.get('tier') ?? '';
  const people = query.get('people') ?? '1';
  const singleDay = date !== null;
  const empty = singleDay ? { times: [] } : { days: [] };
  const now = colomboClock();
  if (!isWorkshopTier(tier) || !/^[1-3]$/.test(people) ||
      ['date', 'month', 'tier', 'people'].some(key => query.getAll(key).length > 1)) {
    return reply(empty, 400);
  }
  if (singleDay) {
    if (month !== null || !dateOnly(date) || date < isoDay(now) || date > isoDay(now + 180 * DAY)) {
      return reply(empty, 400);
    }
  } else {
    if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)) return reply(empty, 400);
    if (month < isoDay(now).slice(0, 7) || month > isoDay(now + 180 * DAY).slice(0, 7)) return reply(empty);
  }

  try {
    const destination = studioDestination(env);
    if (destination.status) return reply(empty, 503);
    const target = new URL(destination.href);
    target.search = new URLSearchParams(singleDay ? { date, tier, people } : { availability: month, tier, people }).toString();
    const response = await send(target, {
      redirect: 'manual',
      signal: AbortSignal.timeout(3000),
      headers: { Accept: 'application/json', Authorization: destination.authorization },
    });
    if (!response.ok) return reply(empty, 503);

    // Reconstruct a public response. Never forward provider headers, bookings,
    // capacity, identifiers, contact details or explanatory error bodies.
    const result = await response.json();
    if (singleDay) {
      const times = result?.times;
      if (result?.date !== date || result?.timeZone !== ZONE ||
          !Array.isArray(times) || times.length > 12 || !times.every(isWorkshopTime)) return reply(empty, 503);
      const local = new Date(colomboClock()).toISOString();
      const future = [...new Set(times)].filter(time => date + 'T' + time > local.slice(0, 16)).sort();
      return reply({ date, times: future, timeZone: ZONE });
    }

    const days = result?.days;
    if (!Array.isArray(days) || days.length > 31) return reply(empty, 503);
    return reply({ days: days
      .filter(day => dateOnly(day?.date).startsWith(month + '-') && ['available', 'full'].includes(day.status))
      .map(({ date, status }) => ({ date, status })) });
  } catch {
    return reply(empty, 503);
  }
}
