import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addDays, availableTimes, colomboDate, displayTime, groupStarts, quickStarts, visitPayload } from '../src/utils/visit.js'
import { createLeadSender } from '../src/utils/leads.js'
import { workshopSelection } from '../src/utils/workshopDesigns.js'

test('a calendar day follows Negombo even when it is yesterday for the guest', () => {
  assert.equal(colomboDate(Date.parse('2026-12-31T18:29Z')), '2026-12-31')
  assert.equal(colomboDate(Date.parse('2026-12-31T18:30Z')), '2027-01-01')
  assert.equal(addDays('2028-02-28', 1), '2028-02-29')
  assert.equal(addDays('2027-01-03', -7), '2026-12-27')
  assert.equal(displayTime('12:00'), '12:00 pm')
  assert.equal(displayTime('00:15'), '12:15 am')
  assert.equal(displayTime('17:30'), '5:30 pm')
})
test('only times for the current day and zone are selectable', () => {
  const date = '2027-01-08'
  const response = { date, times:['12:30','09:00','12:30'], timeZone:'Asia/Colombo' }
  assert.deepEqual(availableTimes(response,date), ['09:00','12:30'])
  assert.deepEqual(availableTimes({...response,times:[]},date), [])
  for (const patch of [{ date:'2027-01-09' }, { timeZone:'UTC' }, { times:['23:62'] }, { times:[{}] }, { times:['24:00'] }]) {
    assert.equal(availableTimes({...response,...patch},date), null)
  }
  const essential = {name:'The Essential',key:'essential'}
  assert.equal(workshopSelection({package:'Essential'},[essential],[]).pkg,essential)
})
test('the time picker offers every available minute, including gaps, noon and midnight', () => {
  const date = '2027-01-08'
  const times = Array.from({length:1440}, (_, i) => new Date(i * 60000).toISOString().slice(11, 16))
  const data = { date, times, timeZone:'Asia/Colombo' }
  const groups = groupStarts(availableTimes(data, date))
  assert.equal(groups.length, 24)
  assert.equal(groups[0].label, '12 am')
  assert.equal(groups[12].label, '12 pm')
  assert.equal(groups[23].label, '11 pm')
  assert.deepEqual(groups.flatMap(g => g.times), times)
  assert.equal(availableTimes({...data, times:[...times,'09:00']}, date), null)
  assert.deepEqual(quickStarts(groups[9].times), ['09:00', '09:15', '09:30', '09:45'])
  const available = ['09:09','09:10','09:11','09:12','09:45','09:59','11:05']
  const open = groupStarts(available)
  assert.deepEqual(open.map(g => g.hour), ['09','11'])
  assert.deepEqual(open.flatMap(g => g.times), available)
  assert.deepEqual(quickStarts(open[0].times), ['09:09', '09:45', '09:59'])
  assert.deepEqual(quickStarts(open[1].times), ['11:05'])
})
test('keep slot requests and open questions separate and deduplicate retries', async t => {
  const form = { source:'book-experience', name:'Guest', email:'guest@example.invalid', phone:'', message:'Two rings',
    preferredDate:'2027-01-08', makers:'2', tier:'', packageName:'Help me choose' }
  const contact = visitPayload(form)
  assert.equal('preferredTime' in contact, false)
  assert.throws(() => visitPayload({...form, makers:'4+', preferredTime:'12:30'}))
  const session = visitPayload({...form,preferredTime:'12:30'})
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url,{body}) => {
    assert.equal(url,'/api/lead')
    calls.push(JSON.parse(body))
    if (calls.length === 1) throw new Error('Offline')
    if (calls.length === 2) return Response.json({error:'slot_unavailable'},{status:409})
    return Response.json({ok:true})
  })
  const send = createLeadSender()
  assert.equal(await send(session), 'failed')
  assert.equal(await send(session), 'stale')
  assert.equal(await send({...session,preferredTime:'15:30'}), 'sent')
  assert.equal(calls[0].submissionId, calls[1].submissionId)
  assert.notEqual(calls[1].submissionId, calls[2].submissionId)
  assert.equal(calls[2].preferredTime,'15:30')
})
