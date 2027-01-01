import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { onRequest } from '../functions/studio/together.js'

const origin = 'https://www.example.test'
const room = '0123456789ab'.repeat(4)
const pair = [
  {metal:'silver',stone:0,knots:[0,0,0]},
  {metal:'rose',stone:8,knots:[-100,0,100],contour:Array(16).fill(-100)}
]
const env = {
  STUDIO_WEBSITE_INTAKE_URL:'https://private.example.test/api/integrations/website-requests',
  STUDIO_WEBSITE_INTAKE_TOKEN:crypto.randomUUID()
}
function send(input, upstream, changes = {}) {
  const request = new Request(origin + '/studio/together' + (changes.query || ''), {
    method:'POST', headers:{ origin, 'Content-Type':'application/json', 'cf-connecting-ip':'192.0.2.1',
      Cookie:'test=private', ...changes.headers },
    body:typeof input === 'string' ? input : JSON.stringify(input)
  })
  return onRequest({request, env}, upstream)
}
test('same-origin co-design relay sends only bounded controls, never room secrets or cookies', async () => {
  let sent
  const expiresAt = Date.now() + 1_790_000
  const res = await send({room,pair,action:'new'}, async (url,init) => {
    sent = {url,init}
    return Response.json({pair,revision:1,expiresAt,privateField:'never'})
  })
  assert.equal(res.status,200)
  assert.equal(res.headers.get('cache-control'),'no-store')
  assert.equal(res.headers.get('access-control-allow-origin'),null)
  assert.deepEqual(await res.json(),{pair,revision:1,expiresAt})
  assert.equal(sent.url,'https://private.example.test/api/integrations/wave-rooms')
  assert.equal(sent.init.redirect,'manual')
  assert.equal(sent.init.headers.Authorization,'Bearer ' + env.STUDIO_WEBSITE_INTAKE_TOKEN)
  assert.equal(sent.init.headers.Cookie,undefined)
  const value = JSON.parse(sent.init.body)
  assert.match(value.bucket,/^[0-9a-f]{64}$/)
  assert.deepEqual(value,{action:'new',pair,bucket:value.bucket,roomHash:createHash('sha256').update(room).digest('hex')})
  assert.equal(sent.init.body.includes(room),false)
  assert.equal(sent.init.body.includes('192.0.2.1'),false)
})
test('rejects foreign origins, malformed commands and non-control data before forwarding', async () => {
  let count = 0
  const upstream = async () => { count++; return Response.json({}) }
  const read = {room,action:'read'}
  for (const [body,changes,status] of [
    [read,{headers:{origin:'https://elsewhere.example.test'}},403],
    [read,{headers:{'sec-fetch-site':'cross-site'}},403],
    [read,{query:'?room='+room},400],
    [read,{headers:{'Content-Type':'text/plain'}},415],
    [' '.repeat(1025),{},413],
    ['{',{},400],
    [{...read,room:'abc'}, {},400],
    [{...read,extra:123},{},400],
    [{...read,action:'edit',pair},{},400],
    [{...read,action:'end',revision:0},{},400],
    [{...read,action:'new',pair:[pair[0],{...pair[1],notes:'private'}]},{},400],
    [{...read,action:'new',pair:[pair[0],{...pair[1],stone:9}]},{},400],
    [{...read,action:'new',pair:[pair[0],{...pair[1],knots:[0,0,101]}]},{},400]
  ]) assert.equal((await send(body,upstream,changes)).status,status)
  assert.equal(count,0)
})
test('relay masks upstream errors and preserves conflict, expiration and capacity signals', async () => {
  for (const status of [404,409,429,401,503]) {
    const res = await send({room,action:'read'},async () => Response.json({error:'private'},{status}))
    assert.equal(res.status,[401,503].includes(status) ? 503 : status)
    assert.deepEqual(await res.json(),{ok:false})
  }
  const redirected = await send({room,action:'read'},async () => Response.redirect('https://other.example.test'))
  assert.equal(redirected.status,503)
  const ended = await send({room,action:'end',revision:1}, async () => Response.json({ended:true,privateField:'hidden'}))
  assert.deepEqual(await ended.json(),{ended:true})
})
