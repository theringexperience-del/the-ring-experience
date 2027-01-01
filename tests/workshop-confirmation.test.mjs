import assert from 'node:assert/strict';
import test from 'node:test';
import { createHmac } from 'node:crypto';
import { onRequestPost } from '../functions/api/workshop-confirmation.js';

const now = Date.parse('2027-01-01T05:00:00Z');
const env = {
  STUDIO_WEBSITE_INTAKE_TOKEN: 'test-studio'.padEnd(40, 'x'),
  RESEND_API_KEY: 'fixture-key',
  RESEND_FROM_EMAIL: 'The Ring Experience <sender@example.test>',
  RESEND_TO_EMAIL: 'staff@example.test',
};
const guest = {
  id: 'req_' + crypto.randomUUID(), email: 'guest+fixture@example.test', ref: 'TRE-00123',
  date: '2027-01-02', time: '14:37', people: 2, packageName: 'Silver & Gold',
};
function submit(send, { data = guest, raw = JSON.stringify(data), body = raw, at = now, headers = {}, config = env } = {}) {
  const signature = createHmac('sha256', env.STUDIO_WEBSITE_INTAKE_TOKEN)
    .update('workshop-confirmation-v1\n' + at + '\n' + raw).digest('hex');
  const request = new Request('https://website.example.test/api/workshop-confirmation', {
    method: 'POST', body,
    headers: { 'Content-Type': 'application/json', 'X-Studio-Timestamp': String(at), 'X-Studio-Signature': signature, ...headers },
  });
  return onRequestPost({ request, env: config }, send);
}

test('signed approval emails one guest the exact confirmed session and retries with the same key', async t => {
  t.mock.method(Date, 'now', () => now);
  const calls = [];
  const send = async (url, options) => {
    calls.push({ url, ...options });
    return Response.json({ id: 'private-provider-id' });
  };
  for (const at of [now, now + 1000]) {
    const response = await submit(send, { at });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'accepted' });
    assert.match(response.headers.get('Cache-Control'), /no-store/);
  }
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.url, 'https://api.resend.com/emails');
    assert.equal(call.method, 'POST');
    assert.equal(call.redirect, 'manual');
    assert.equal(call.headers.Authorization, 'Bearer fixture-key');
    assert.equal(call.headers['Idempotency-Key'], 'workshop-confirmation/' + guest.id);
    assert.equal(call.body, calls[0].body);
    const message = JSON.parse(call.body);
    assert.deepEqual(message.to, [guest.email]);
    assert.equal(message.from, env.RESEND_FROM_EMAIL);
    assert.deepEqual(message.reply_to, ['theringexperience@gmail.com']);
    assert.match(message.subject, /confirmed/);
    assert.match(message.html, /Silver &amp; Gold/);
    assert.match(message.text, /Silver & Gold/);
    for (const content of [message.html, message.text]) {
      for (const phrase of ['Saturday, 2 January 2027', '2:37 pm Sri Lanka time', '2 makers', guest.ref,
        '63/1 Porutota Road, Negombo', 'https://maps.app.goo.gl/']) assert.ok(content.includes(phrase));
    }
    assert.doesNotMatch(call.body, /staff@|req_|payment|deposit|pages\.dev|STUDIO_WEBSITE/i);
  }
});

test('only a timely signature on the exact message can invoke the confirmation sender', async t => {
  t.mock.method(Date, 'now', () => now);
  const send = t.mock.fn();
  for (const options of [
    { headers: { 'X-Studio-Signature': '' } }, { headers: { 'X-Studio-Timestamp': '' } },
    { at: now - 90001 }, { at: now + 90001 }, { headers: { 'Content-Type': 'text/plain' } },
    { body: JSON.stringify({ ...guest, email: 'other@example.test' }) },
    { config: { ...env, STUDIO_WEBSITE_INTAKE_TOKEN: 'z'.repeat(40) } },
    { config: { ...env, STUDIO_WEBSITE_INTAKE_TOKEN: '' } }, { raw: '{' },
    { raw: ' '.repeat(4096) + JSON.stringify(guest) }, { headers: { 'Content-Length': '20000' } },
  ]) {
    const response = await submit(send, options);
    assert.ok([400, 403].includes(response.status));
    assert.deepEqual(await response.json(), { status: 'unavailable' });
  }
  assert.equal(send.mock.callCount(), 0);
});

test('rejects invalid or past sessions, multiple recipients, extra fields and arbitrary content', async t => {
  t.mock.method(Date, 'now', () => now);
  const send = t.mock.fn();
  for (const change of [
    { id: 'wrong' }, { ref: 'TRE-00123\nBCC' }, { date: '2027-02-30' }, { time: '12:60' },
    { date: '2027-01-01', time: '10:30' }, { people: '2' }, { people: 0 }, { people: 21 },
    { email: 'a@test.invalid,b@test.invalid' }, { email: [guest.email] }, { email: 'A <a@test.invalid>' },
    { packageName: 'x'.repeat(101) }, { packageName: '<a href="#">link</a>' }, { packageName: 'https://example.test' },
    { subject: 'Unapproved email' }, { notes: 'private notes' }, { id: undefined },
  ]) {
    const response = await submit(send, { data: { ...guest, ...change } });
    assert.equal(response.status, 403, JSON.stringify(change));
  }
  assert.equal(send.mock.callCount(), 0);
});

test('misconfiguration, redirects, failures and incomplete provider receipts never imply success', async t => {
  t.mock.method(Date, 'now', () => now);
  const send = t.mock.fn();
  for (const config of [{ ...env, RESEND_API_KEY: '' }, { ...env, RESEND_FROM_EMAIL: 'invalid' }]) {
    assert.equal((await submit(send, { config })).status, 503);
  }
  assert.equal(send.mock.callCount(), 0);
  for (const attempt of [
    () => Response.redirect('https://redirect.example.test/'),
    () => Response.json({ id: 'untrusted', message: 'private' }, { status: 500 }),
    () => Response.json({ success: true }), () => { throw Error('private'); },
  ]) {
    const response = await submit(attempt);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { status: 'unavailable' });
  }
});
