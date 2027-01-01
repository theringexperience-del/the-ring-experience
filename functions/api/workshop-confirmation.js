import { dateOnly, isWorkshopTime } from './studio-booking.js';

// Only the private Studio signs these events, after saving reception's approval.
// The website chooses the sender, subject, template and directions.
const contact = 'theringexperience@gmail.com';
const location = '63/1 Porutota Road, Negombo 11500, Sri Lanka';
const directions = 'https://maps.app.goo.gl/DgFSXxdyEZRAjRqV7?g_st=ic';
const fields = ['id', 'email', 'ref', 'date', 'time', 'people', 'packageName'];
const maxBytes = 4096;
const encoder = new TextEncoder();

function reply(status) {
  return Response.json({ status: status === 200 ? 'accepted' : 'unavailable' }, {
    status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

function mailbox(value) {
  return typeof value === 'string' && value.length <= 254 && !value.includes('..') &&
    /^[\w!$'*+~-]+(?:\.[\w!$'*+~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(value);
}

function validEvent(event) {
  if (!event || typeof event !== 'object' || Object.keys(event).length !== fields.length ||
      !fields.every(key => Object.hasOwn(event, key) && (key === 'people' || typeof event[key] === 'string'))) return false;
  const { id, email, ref, date, time, people, packageName } = event;
  return /^req_[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id) &&
    mailbox(email) && /^[a-z0-9-]{1,12}-\d{5,12}$/i.test(ref) &&
    dateOnly(date) && isWorkshopTime(time) && Date.parse(date + 'T' + time + ':00+05:30') > Date.now() &&
    Number.isInteger(people) && people >= 1 && people <= 20 &&
    packageName.trim() && packageName.length <= 100 && !/[<>@\x00-\x1f\x7f]|:\/\/|www\./i.test(packageName);
}

async function signedEvent(request, secret) {
  const timestamp = request.headers.get('X-Studio-Timestamp') || '';
  const signature = request.headers.get('X-Studio-Signature') || '';
  if (!/^\d{13}$/.test(timestamp) || Math.abs(Date.now() - Number(timestamp)) > 90000 ||
      !/^[a-f0-9]{64}$/.test(signature) || !request.body ||
      Number(request.headers.get('Content-Length')) > maxBytes) return null;

  // Limit streamed bodies too. Authenticate exactly the bytes received before parsing.
  const prefix = encoder.encode('workshop-confirmation-v1\n' + timestamp + '\n');
  const bytes = new Uint8Array(prefix.length + maxBytes);
  bytes.set(prefix);
  let end = prefix.length;
  const reader = request.body.getReader();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (end + value.length > bytes.length) {
      await reader.cancel();
      return null;
    }
    bytes.set(value, end);
    end += value.length;
  }
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const mac = Uint8Array.from(signature.match(/../g), pair => parseInt(pair, 16));
  if (!await crypto.subtle.verify('HMAC', key, mac, bytes.subarray(0, end))) return null;
  const event = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(prefix.length, end)));
  return validEvent(event) ? event : null;
}

function confirmation({ email, ref, date, time, people, packageName }, from) {
  const day = new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  const hour = Number(time.slice(0, 2));
  const start = (hour % 12 || 12) + time.slice(2) + (hour < 12 ? ' am' : ' pm') + ' Sri Lanka time';
  const session = packageName + ' · ' + people + (people === 1 ? ' maker' : ' makers');
  const title = 'Your workshop is confirmed';
  const closing = 'We look forward to making rings with you. If your plans change, reply to this email and include your booking reference.';
  const safeSession = session.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return {
    from, to: [email], reply_to: [contact], subject: title + ' · ' + day + ' · The Ring Experience',
    text: [title, day, start, session, 'Booking reference ' + ref, '', 'The Ring Experience', location,
      directions, '', closing, contact].join('\n'),
    html: `<div style="margin:auto;max-width:540px;background:#faf6ee;color:#3d2d23;padding:28px;font:16px/1.55 Arial,sans-serif">
      <p style="margin:0;color:#765638;font-size:12px;letter-spacing:2px">THE RING EXPERIENCE</p>
      <h1 style="font:normal 30px/1.15 Georgia,serif;margin:14px 0 22px">${title}</h1>
      <div style="border-top:1px solid #d9c7ae;border-bottom:1px solid #d9c7ae;padding:16px 0">
        <strong>${day}<br>${start}</strong><br>${safeSession}<br>Booking reference ${ref}
      </div>
      <p>${location}<br><a href="${directions}" style="color:#335449">Get directions</a></p>
      <p>${closing}</p><p style="margin-bottom:0">The Ring Experience<br>${contact}</p>
    </div>`,
  };
}

export async function onRequestPost({ request, env }, send = fetch) {
  if (request.method !== 'POST' || !/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) return reply(400);
  const secret = env.STUDIO_WEBSITE_INTAKE_TOKEN;
  if (typeof secret !== 'string' || !/^\S{32,256}$/.test(secret)) return reply(403);
  const event = await signedEvent(request, secret).catch(() => null);
  if (!event) return reply(403);
  const from = env.RESEND_FROM_EMAIL?.trim() || '';
  const named = /^[^<>\r\n,;]+<([^<>]+)>$/.exec(from);
  if (!env.RESEND_API_KEY || !mailbox(named ? named[1] : from)) return reply(503);
  try {
    const response = await send('https://api.resend.com/emails', {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(5000),
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json',
        'Idempotency-Key': 'workshop-confirmation/' + event.id,
      },
      body: JSON.stringify(confirmation(event, from)),
    });
    if (response.ok) {
      const result = await response.json();
      if (typeof result?.id === 'string' && result.id) return reply(200);
    }
  } catch { /* The authenticated Studio can retry the same event safely. */ }
  return reply(502);
}
