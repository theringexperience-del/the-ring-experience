import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet } from '../functions/api/workshop-availability.js';
import { onRequestPost } from '../functions/api/lead.js';

const studio = 'https://studio.example.test/api/integrations/website-requests';
const staff = 'staff@example.invalid';
const env = {
  STUDIO_WEBSITE_INTAKE_URL: studio,
  STUDIO_WEBSITE_INTAKE_TOKEN: 'intake-fixture'.padEnd(40, 'a'),
  RESEND_API_KEY: 'fixture',
  RESEND_FROM_EMAIL: 'sender@example.invalid',
  RESEND_TO_EMAIL: staff,
};
const now = Date.parse('2027-01-01T05:00:00Z'); // 10:30 in Negombo
const date = '2027-01-08';
const slots = { date, times: ['09:00', '13:30'], timeZone: 'Asia/Colombo' };
const guest = {
  name: 'Fixture guest', email: 'maker@example.test', source: 'book-experience',
  packageName: 'Help me choose', tier: '', preferredDate: date, preferredTime: '13:30',
  makers: '2', message: 'Number of makers: 2\n\n<gold> & silver', submissionId: 'client-request-099',
};
const receipt = { status: 'received', id: 'req_fixture', preferredTime: guest.preferredTime };
const query = (params, bindings = env) => ({
  request: new Request('https://website.example.test/api/workshop-availability?' + params), env: bindings,
});
const submit = (data, bindings = env) => onRequestPost({
  env: bindings,
  request: new Request('https://website.example.test/api/lead', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  }),
});

test('only upcoming local times for the chosen day, tier and group reach the browser', async t => {
  t.mock.method(Date, 'now', () => now);
  for (const tier of ['', 'essential', 'signature', 'ceremony']) {
    let call;
    const params = 'date=2027-01-01&tier=' + tier + '&people=2';
    const response = await onRequestGet(query(params + '&private=ignore'), async (url, init) => {
      call = { href: url.href, init };
      return Response.json({ ...slots, date: '2027-01-01', times: ['13:30','09:00','10:31','10:30','13:30'],
        capacity: 3, bookings: ['private'] }, { headers: { 'X-Private': 'private' } });
    });
    assert.equal(call.href, studio + '?' + params);
    assert.equal(call.init.headers.Authorization, 'Bearer ' + env.STUDIO_WEBSITE_INTAKE_TOKEN);
    assert.equal(call.init.redirect, 'manual');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.has('X-Private'), false);
    assert.deepEqual(await response.json(), { ...slots, date: '2027-01-01', times: ['10:31','13:30'] });
  }
});

test('all available starts reach the guest, with no private calendar fields or invented gaps', async t => {
  t.mock.method(Date, 'now', () => now);
  const times = Array.from({length: 421}, (_, i) => new Date((9 * 60 + i) * 60000).toISOString().slice(11, 16))
    .filter(time => !['10:00', '14:15', '14:30'].includes(time));
  const res = await onRequestGet(query('date=' + date + '&tier=essential&people=1'), () =>
    Response.json({ ...slots, times: [...times].reverse(), bookings: ['private'], capacity: 3 }));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ...slots, times });
});

test('a full day differs from invalid, offline, mismatched or unsafe slot responses', async t => {
  t.mock.method(Date, 'now', () => now);
  const start = query('date=' + date);
  const empty = await onRequestGet(start, () => Response.json({ ...slots, times: [] }));
  assert.equal(empty.status, 200);
  assert.deepEqual(await empty.json(), { ...slots, times: [] });
  for (const raw of [null, { status: 'ready' }, { ...slots, date: '2027-01-09' },
    { ...slots, timeZone: 'UTC' }, { ...slots, times: ['11:00', '25:00'] },
    { ...slots, times: Array(1441).fill('14:00') }, { ...slots, times: [{ phone: 'private' }] }]) {
    const res = await onRequestGet(start, () => Response.json(raw));
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { times: [] });
  }
  for (const status of [302, 401, 500]) {
    const res = await onRequestGet(start, () => new Response('private', { status }));
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { times: [] });
  }
});

test('calendar uses the Sri Lankan day and permits a horizon of 180 days inclusive', async t => {
  t.mock.method(Date, 'now', () => Date.parse('2026-12-31T18:30:00Z'));
  const calls = [];
  const send = url => {
    calls.push(url.searchParams.get('date'));
    return Response.json({ ...slots, date: calls.at(-1) });
  };
  for (const param of ['date=2026-12-31','date=2027-07-01','date=2027-02-29','date=',
    'date=' + date + '&date=' + date, 'date=' + date + '&month=2027-01',
    'date=' + date + '&tier=hidden', 'date=' + date + '&people=4']) {
    const res = await onRequestGet(query(param), send);
    assert.equal(res.status, 400, param);
  }
  assert.equal((await onRequestGet(query('date=' + date, {}), send)).status, 503);
  assert.equal((await onRequestGet(query('date=2027-06-30'), send)).status, 200);
  assert.deepEqual(calls, ['2027-06-30']);
});

test('a guest may request a start between quarter hours without rounding in the relay or staff email', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(JSON.parse(options.body));
    return Response.json(url === studio ? { ...receipt, preferredTime:'11:37' } : { id:'email' });
  });
  const response = await submit({ ...guest, preferredTime:'11:37' });
  assert.equal(response.status, 200);
  assert.equal(calls[0].preferredTime, '11:37');
  assert.match(calls[1].subject, /11:37 Sri Lanka/);
  assert.match(calls[1].html, /11:37 \(Sri Lanka time\)/);
});

test('timed requests persist before a single staff email and a nine-column sheet row', async t => {
  const calls = [];
  const sheets = {
    ...env, GOOGLE_SHEETS_SPREADSHEET_ID: 'fixture', GOOGLE_SHEETS_CLIENT_EMAIL: 'fixture@example.test',
    GOOGLE_SHEETS_PRIVATE_KEY: 'AA==',
  };
  t.mock.method(crypto.subtle, 'importKey', async () => ({}));
  t.mock.method(crypto.subtle, 'sign', async () => new ArrayBuffer(0));
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, body: options.body });
    if (url === studio) {
      if (calls.length === 1) throw new Error('lost acknowledgement');
      return Response.json(receipt);
    }
    if (url === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'fixture' });
    return Response.json({ id: 'fixture' });
  });
  const result = await submit({ ...guest, status: 'confirmed', deposit: 10, private: true }, sheets);
  assert.deepEqual(await result.json(), { ok: true });
  assert.equal(calls.length, 5);
  assert.deepEqual(calls.slice(0, 2).map(c => c.url), [studio, studio]);
  assert.equal(calls[0].body, calls[1].body);
  assert.deepEqual(JSON.parse(calls[0].body), {
    idempotencyKey: guest.submissionId, name: guest.name, email: guest.email, phone: '',
    packageName: guest.packageName, tier: '', preferredDate: date, preferredTime: '13:30',
    people: 2, notes: guest.message,
  });
  const email = JSON.parse(calls.find(c => c.url === 'https://api.resend.com/emails').body);
  assert.deepEqual(email.to, [staff]);
  assert.deepEqual(email.reply_to, [guest.email]);
  assert.ok(email.subject.includes(date + ' · 13:30 Sri Lanka'));
  assert.match(email.html, /Awaiting confirmation/);
  assert.match(email.html, /Preferred time<\/td><td[^>]*>13:30 \(Sri Lanka time\)<\/td>/);
  assert.match(email.html, /Preferred date<\/td><td[^>]*>2027-01-08<\/td>/);
  assert.match(email.html, /Number of makers<\/td><td[^>]*>2<\/td>/);
  assert.match(email.html, /Number of makers: 2\n\n&lt;gold&gt; &amp; silver/);
  assert.doesNotMatch(email.html, /intake-fixture|<gold>/);
  const [row] = JSON.parse(calls.find(c => c.url.startsWith('https://sheets.googleapis.com/')).body).values;
  assert.equal(row.length, 9);
  assert.equal(row[6], date);
  assert.match(row[7], /^Preferred time: 13:30 \(Sri Lanka time\).*Pending confirmation/);
  assert.ok(row[7].endsWith(guest.message));
  assert.equal(row[8], 'false');
});

test('a start rejected by Studio never reaches mail or sheet and does not retry a known conflict', async t => {
  const calls = [];
  const sheetAccess = t.mock.method(crypto.subtle, 'importKey', async () => ({}));
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, body: options.body });
    return Response.json({ code: 'slot_unavailable', error: 'private' }, { status: 409 });
  });
  const res = await submit({ ...guest, source: 'our-offers', tier: 'essential', packageName: 'The Essential' },
    { ...env, GOOGLE_SHEETS_SPREADSHEET_ID: 'fixture', GOOGLE_SHEETS_CLIENT_EMAIL: 'fixture@example.test',
      GOOGLE_SHEETS_PRIVATE_KEY: 'AA==' });
  assert.equal(res.status, 409);
  assert.deepEqual(await res.json(), { ok: false, error: 'slot_unavailable' });
  assert.deepEqual(calls.map(c => c.url), [studio]);
  assert.equal(sheetAccess.mock.callCount(), 0);
  assert.equal(JSON.parse(calls[0].body).tier, 'essential');
});

test('an incomplete acknowledgement, outage or absent integration never claims timed delivery', async t => {
  const calls = [];
  let reply;
  t.mock.method(globalThis, 'fetch', async url => { calls.push(url); return reply(); });
  for (const ack of [null, { status: 'received', id: 'fixture' }, { ...receipt, preferredTime: '15:00' }]) {
    reply = () => ack ? Response.json(ack) : new Response('private', { status: 500 });
    const res = await submit(guest);
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { ok: false, error: 'calendar_unavailable' });
  }
  assert.equal((await submit(guest, { ...env, STUDIO_WEBSITE_INTAKE_TOKEN: '' })).status, 503);
  assert.deepEqual(calls, Array(6).fill(studio));
});

test('malformed timed bookings cannot silently become general enquiries', async t => {
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async () => { requests++; return Response.json(receipt); });
  for (const change of [{ tier: 'other' }, { tier: 'signature' }, { packageName: 'The Ceremony' },
    { tier: 'essential', packageName: 'Signature Gem Discovery' }, { preferredDate: '2027-02-29' }, { preferredDate: '' },
    { preferredTime: '9:00' }, { preferredTime: '13:60' }, { preferredTime: ['13:30'] },
    { makers: '4 or more' }, { makers: 0 }, { source: 'contact' }]) {
    assert.equal((await submit({ ...guest, ...change })).status, 400);
  }
  assert.equal(requests, 0);
});
