import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nextOpenings, requestedStart } from '../src/utils/openings.js'

const date = '2027-01-31'
const now = Date.parse('2027-01-31T05:00:00Z') // 10:30 in Negombo
const day = (date, times) => ({ date, timeZone:'Asia/Colombo', times })

test('only plausible, future quarter-hour route hints can be checked', () => {
  const hint = { date, time:'10:45' }
  assert.deepEqual(requestedStart(hint, now), hint)
  for (const patch of [
    { time:'10:30' }, { time:'07:15' }, { time:'10:57' }, { time:['10:45'] }, { time:'24:00' },
    { date:['2027-02-01'] }, { date:'2027-02-29' }, { date:'2027-07-31' }, { date:'2027-01-30' }
  ]) assert.equal(requestedStart({ ...hint, ...patch }, now), null)
})

test('a visible workshop needs one lookup when today has openings', async t => {
  t.mock.method(Date, 'now', () => now)
  const controller = new AbortController()
  const send = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, '/api/workshop-availability?date=2027-01-31&tier=ceremony&people=3')
    assert.equal(init.cache, 'no-store')
    assert.equal(init.signal, controller.signal)
    return Response.json(day(date, ['13:30','10:15','11:05','12:45','12:45','11:30']))
  })
  assert.deepEqual(await nextOpenings('ceremony', 3, controller.signal), { date, times:['11:30','12:45'] })
  assert.equal(send.mock.callCount(), 1)
})

test('after a full day only a fresh day lookup supplies the start, including across months', async t => {
  t.mock.method(Date, 'now', () => now)
  const responses = [
    day(date, []),
    { days:[{ date:'2027-02-03', status:'available' }, { date:'2027-02-01', status:'full' }, { date:'2027-02-02', status:'available' }] },
    day('2027-02-02', ['14:00'])
  ]
  const calls = [], later = t.mock.fn()
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url.split('?')[1])
    return Response.json(responses.shift())
  })
  assert.deepEqual(await nextOpenings('signature', 2, undefined, later), { date:'2027-02-02', times:['14:00'] })
  assert.equal(later.mock.callCount(), 2)
  assert.deepEqual(calls, [
    'date=2027-01-31&tier=signature&people=2',
    'month=2027-02&tier=signature&people=2',
    'date=2027-02-02&tier=signature&people=2'
  ])
})

test('stale, incomplete or offline calendars never invent openings', async t => {
  t.mock.method(Date, 'now', () => now)
  const responses = [day(date,[]), { days:[{ date:'2027-02-03', status:'available' }] }, day('2027-02-03',[]),
    day('2027-01-30',['11:00']), { ...day(date,['11:00']), timeZone:'UTC' }, day(date,[]), { days:[] }]
  t.mock.method(globalThis, 'fetch', async () => responses.length
    ? Response.json(responses.shift())
    : Response.json(day(date,['11:00']), { status:503 }))
  assert.equal(await nextOpenings('essential', 1), null)
  await assert.rejects(nextOpenings('essential', 1))
  await assert.rejects(nextOpenings('essential', 1))
  assert.equal(await nextOpenings('essential', 1), null)
  await assert.rejects(nextOpenings('essential', 1))
})
