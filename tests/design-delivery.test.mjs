import test from 'node:test'
import assert from 'node:assert/strict'
import { onRequestPost } from '../functions/api/lead.js'
import { onRequestGet, publicMenu } from '../functions/studio/menu.js'
import { createLeadSender } from '../src/utils/leads.js'
import { visitPayload } from '../src/utils/visit.js'
import { cleanPass } from '../public-studio/designer/pass.js'
import { waveRing } from '../public-studio/showroom/wave.js'

const intake = 'https://studio.example.test/api/integrations/website-requests'
const env = { STUDIO_WEBSITE_INTAKE_URL:intake, STUDIO_WEBSITE_INTAKE_TOKEN:crypto.randomUUID(),
  RESEND_API_KEY:'test', RESEND_FROM_EMAIL:'test@example.invalid', RESEND_TO_EMAIL:'staff@example.invalid' }
const rings = [0,1].map((stone,i) => waveRing({metal:'silver',stone,knots:[5,-15,0]},i))
rings[0].c.engraving = {text:'PRIVATE-INSCRIPTION',style:'serif',mark:'',seed:9}
// Match the JSON representation saved in the guest tab (including -0 → 0).
const design = JSON.parse(JSON.stringify(cleanPass({rings,active:1})))
const guest = {name:'Synthetic guest',email:'guest@example.invalid',phone:'',message:'Ask about delivery to Rome, Italy',design,designConsent:true}
const commission = {...guest,kind:'commission',source:'custom-jewellery'}
const session = {...guest,source:'book-experience',packageName:'Signature',tier:'signature',
  makers:'2',preferredDate:'2027-01-18',preferredTime:'17:45'}
const receipt = {status:'received',id:'req_synthetic',designReceived:true}

// Exercise the browser sender and real website handler. All provider calls
// are intercepted in the same test, including the staff notification.
function fixture(t, acknowledge) {
  const submissions = [], requests = [], mail = []
  t.mock.method(globalThis,'fetch',async (url,init) => {
    if (url === '/api/lead') {
      submissions.push(init)
      return onRequestPost({env,request:new Request('https://site.example.test/api/lead',init)})
    }
    if (url === intake) {
      requests.push(JSON.parse(init.body))
      return acknowledge()
    }
    mail.push({url,body:init.body})
    return Response.json({id:'synthetic-mail'})
  })
  return {send:createLeadSender(),submissions,requests,mail}
}

test('a commission sends both editable rings privately without scheduling a workshop',async t => {
  const f = fixture(t,() => Response.json({...receipt,kind:'commission'}))
  assert.equal(await f.send({...commission,design:{...design,photo:'PRIVATE-PHOTO'}}),'sent')
  assert.equal(f.submissions[0].headers['X-Ring-Design'],'1')
  assert.equal(f.submissions[0].keepalive,undefined)
  assert.equal(f.requests.length,1)
  const [request] = f.requests
  assert.equal(request.kind,'commission')
  assert.equal(request.notes,guest.message)
  assert.equal(request.designConsent,true)
  assert.deepEqual(request.design,design)
  for (const key of ['preferredTime','preferredDate','people','tier']) assert.ok(!(key in request))
  assert.equal(f.mail.length,1)
  assert.equal(f.mail[0].url,'https://api.resend.com/emails')
  assert.match(f.mail[0].body,/Custom jewellery enquiry/)
  assert.doesNotMatch(f.mail[0].body,/PRIVATE-|nestCurve|designConsent/)
})

test('unconsented or invalid models and commissions carrying a slot stop before delivery',async t => {
  const f = fixture(t,() => Response.json(receipt))
  assert.ok(!('design' in visitPayload({...session,designConsent:false})))
  for (const change of [{designConsent:false},{designConsent:undefined},{design:{rings:[]}},
    {preferredTime:'12:00'},{preferredDate:session.preferredDate},{makers:'2'}]) {
    assert.equal(await f.send({...commission,...change}),'failed')
  }
  assert.equal(f.requests.length + f.mail.length,0)
})

test('an attached workshop request preserves the exact slot and never emails a stale request',async t => {
  let stale = true
  const f = fixture(t,() => stale ? Response.json({code:'slot_unavailable'},{status:409})
    : Response.json({...receipt,preferredTime:session.preferredTime}))
  const payload = visitPayload(session)
  assert.equal(await f.send(payload),'stale')
  assert.equal(f.mail.length,0)
  stale = false
  assert.equal(await f.send(payload),'sent')
  assert.deepEqual(f.requests[0],f.requests[1])
  const [req] = f.requests
  assert.deepEqual([req.preferredDate,req.preferredTime,req.tier,req.people],[session.preferredDate,'17:45','signature',2])
  assert.deepEqual(req.design,design)
  assert.equal(f.mail.length,1)
  assert.doesNotMatch(f.mail[0].body,/PRIVATE-INSCRIPTION/)
})

test('an incomplete receipt retries once without claiming delivery or emailing staff',async t => {
  let result
  const f = fixture(t,() => Response.json(result))
  for (const [payload,ack] of [[commission,receipt],[commission,{...receipt,kind:'commission',designReceived:false}],
    [visitPayload(session),{...receipt,preferredTime:'17:30'}]]) {
    result = ack
    const count = f.requests.length
    assert.equal(await f.send(payload),'failed')
    assert.equal(f.requests.length,count+2)
    assert.deepEqual(f.requests[count],f.requests[count+1])
  }
  assert.equal(f.mail.length,0)
})

test('menu exposes published LKR prices and eligible stones only',async t => {
  const stone = {name:'Blue sapphire',price:6000,shape:'oval',length:5,width:3,depth:2,color:'#123456',dome:false}
  const data = {currency:'LKR',source:'studio',extraSilverRate:2000,settingFee:-10,
    packages:[{id:'signature',name:'private label',price:29999,silver:5,cost:200},{id:'internal',price:1,silver:2}],
    gems:[{...stone,stockId:'private'}, {...stone,width:6}, {...stone,name:'unknown'}]}
  const calls = []
  t.mock.method(globalThis,'fetch',async (url,options) => {
    calls.push({url,options})
    return Response.json(data)
  })
  const res = await onRequestGet({env})
  assert.equal(calls[0].url,intake+'?rates=1')
  assert.equal(calls[0].options.redirect,'manual')
  assert.equal(calls[0].options.headers.Authorization,'Bearer '+env.STUDIO_WEBSITE_INTAKE_TOKEN)
  assert.match(res.headers.get('cache-control'),/no-store/)
  assert.deepEqual(await res.json(),{currency:'LKR',source:'studio',extraSilverRate:2000,settingFee:null,
    textureFee:null,goldRate:null,packages:[{id:'signature',name:'Signature Gem Discovery',price:29999,silver:5}],gems:[stone]})
  assert.deepEqual(publicMenu({...data,source:'disabled'}).gems,[])
  assert.equal(publicMenu({...data,currency:'USD'}),null)
  assert.equal((await onRequestGet({env:{}})).status,503)
  assert.equal(calls.length,1)
})
