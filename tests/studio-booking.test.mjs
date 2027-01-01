import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/lead.js';
import {checkStudioHealth, sendBookingToStudio} from '../functions/api/studio-booking.js';
const env={STUDIO_WEBSITE_INTAKE_URL:'https://studio.example.test/api/integrations/website-requests',STUDIO_WEBSITE_INTAKE_TOKEN:'fixture-token-'.padEnd(40, 'a')};
const lead={source:'book-experience',submissionId:'test-booking-one',name:'Fixture guest',email:'test@example.test',phone:'',
 packageName:'The Essential',preferredDate:'2026-02-30',makers:'4 or more — confirm space',message:'Number of makers: 4 or more',newsletterConsent:true,status:'confirmed',deposit:100};
test('only the two booking forms forward and only minimum fields travel',async()=>{
 const calls=[];
 const out=await sendBookingToStudio(env,lead,async (url,r)=>{
  calls.push({url,r,json:JSON.parse(r.body)});
  return calls.length===1?new Response(null,{status:502}):Response.json({id:'req_fixture',status:'received'});
 });
 assert.deepEqual(out,{status:'synced',id:'req_fixture'});
 assert.equal(calls.length,2);
 assert.deepEqual(calls[0].json,calls[1].json);
 assert.deepEqual(Object.keys(calls[0].json).sort(),['email','idempotencyKey','name','notes','packageName','people','phone','preferredDate']);
 assert.equal(calls[0].json.preferredDate,'');
 assert.equal(calls[0].json.people,null);
 assert.match(calls[0].json.notes,/2026-02-30/);
 assert.equal(calls[0].r.redirect,'manual');
 assert.equal(calls[0].r.headers.Authorization,'Bearer ' + env.STUDIO_WEBSITE_INTAKE_TOKEN);
 assert.deepEqual(await sendBookingToStudio(env,{...lead,source:'contact'},()=>assert.fail()),{status:'not-a-booking'});
});
test('bad or absent config does not contact another host and failures are explicit',async()=>{
 assert.deepEqual(await sendBookingToStudio({},lead,()=>assert.fail()),{status:'disabled'});
 assert.deepEqual(await sendBookingToStudio({...env,STUDIO_WEBSITE_INTAKE_URL:'http://studio.example.test/api/integrations/website-requests'},lead,()=>assert.fail()),{status:'failed',code:'configuration'});
 assert.deepEqual(await sendBookingToStudio(env,{...lead,source:'our-offers'},()=>new Response('',{status:401})),{status:'failed',code:'authentication'});
});

test('server health check is read-only and never reports upstream data',async()=>{
 const calls=[];
 const ready=await checkStudioHealth(env,(url,options)=>{
  calls.push({url,...options});
  return Response.json({status:'ready',unexpected:'never expose'});
 });
 assert.deepEqual(ready,{status:'ready'});
 assert.equal(calls.length,1);
 const [request]=calls;
 assert.equal(request.url,env.STUDIO_WEBSITE_INTAKE_URL);
 assert.equal(request.method,'GET');
 assert.equal(request.redirect,'manual');
 assert.equal(request.cache,undefined);
 assert.equal(request.body,undefined);
 assert.equal(request.headers.Authorization,'Bearer '+env.STUDIO_WEBSITE_INTAKE_TOKEN);
 for(const [status,code] of [[401,'authentication'],[405,'route'],[409,'busy'],[503,'unavailable'],[400,'rejected'],[200,'unexpected_response']]){
  assert.deepEqual(await checkStudioHealth(env,()=>new Response('private upstream data',{status})),{status:'failed',code});
 }
 assert.deepEqual(await checkStudioHealth(env,()=>{throw new DOMException('upstream detail','TimeoutError')}),{status:'failed',code:'timeout'});
 assert.deepEqual(await checkStudioHealth(env,()=>{throw Error('upstream detail')}),{status:'failed',code:'connection'});
});

test('bad credentials or endpoint never send a health request',async()=>{
 let calls=0;
 const send=()=>{calls++;return Response.json({status:'ready'})};
 assert.deepEqual(await checkStudioHealth({},send),{status:'disabled'});
 for(const override of [{STUDIO_WEBSITE_INTAKE_TOKEN:'short'}, {STUDIO_WEBSITE_INTAKE_URL:''},
    {STUDIO_WEBSITE_INTAKE_URL:env.STUDIO_WEBSITE_INTAKE_URL+'?query=1'}, {STUDIO_WEBSITE_INTAKE_URL:'https://studio.example.test/'}]){
  assert.deepEqual(await checkStudioHealth({...env,...override},send),{status:'failed',code:'configuration'});
 }
 assert.equal(calls,0);
});

const staffEnv={...env,RESEND_API_KEY:'fixture',RESEND_FROM_EMAIL:'sender@example.invalid',RESEND_TO_EMAIL:'staff@example.invalid'};
function submit(bindings,data=lead){
 return onRequestPost({env:bindings,request:new Request('https://website.example.test/api/lead',{
  method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json'}
 })});
}

test('a lost acknowledgement reuses one generated ID in both attempts and a single staff receipt',async t=>{
 const posts=[],mail=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(url===env.STUDIO_WEBSITE_INTAKE_URL){
   posts.push(JSON.parse(options.body));
   if(posts.length===1)throw Error('unreachable');
   return Response.json({id:'req_fixture',status:'received'});
  }
  assert.equal(url,'https://api.resend.com/emails');
  mail.push(JSON.parse(options.body));return Response.json({id:'receipt'});
 });
 const response=await submit(staffEnv,{...lead,submissionId:'invalid id!'});
 assert.deepEqual(await response.json(),{ok:true});
 assert.equal(posts.length,2);
 assert.deepEqual(posts[0],posts[1]);
 assert.match(posts[0].idempotencyKey,/^[A-Za-z0-9_-]{36}$/);
 assert.equal(mail.length,1);
 assert.deepEqual(mail[0].to,[staffEnv.RESEND_TO_EMAIL]);
 assert.ok(mail[0].html.includes(posts[0].idempotencyKey));
 assert.match(mail[0].html,/Saved for receptionist review · req_fixture/);
});

test('only configured staff receive a bounded failure code and the original submission ID',async t=>{
 const mail=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(url===env.STUDIO_WEBSITE_INTAKE_URL)return new Response('upstream private detail',{status:401});
  assert.equal(url,'https://api.resend.com/emails');
  mail.push(JSON.parse(options.body));return Response.json({id:'receipt'});
 });
 for(const bindings of [staffEnv,{...staffEnv,STUDIO_WEBSITE_INTAKE_URL:'',STUDIO_WEBSITE_INTAKE_TOKEN:''},{...staffEnv,RESEND_TO_EMAIL:''}]){
  const response=await submit(bindings,{...lead,recipientEmail:'external@example.invalid',studioDelivery:{status:'synced',id:'spoofed'}});
  if(bindings.RESEND_TO_EMAIL)assert.deepEqual(await response.json(),{ok:true});
  else assert.equal(response.status,500);
 }
 assert.equal(mail.length,2);
 assert.ok(mail.every(m=>m.to.length===1&&m.to[0]===staffEnv.RESEND_TO_EMAIL));
 assert.match(mail[0].html,/Submission ID/);
 assert.ok(mail[0].html.includes(lead.submissionId));
 assert.match(mail[0].html,/Not synced.*authentication/);
 assert.match(mail[1].html,/Not synced.*disabled/);

 assert.doesNotMatch(JSON.stringify(mail),/upstream private detail|spoofed|fixture-token/);
});

test('no provider error details or staff diagnostics in the public response',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response('provider data must remain private',{status:403}));
 const response=await submit(staffEnv);
 assert.equal(response.status,500);
 assert.deepEqual(await response.json(),{ok:false,error:'lead_delivery_failed'});
});

test('Workers-compatible requests reject every redirect without resending a token or guest data',async()=>{
 for(const status of [301,302,303,307,308]){
  for(const run of [send=>checkStudioHealth(env,send),send=>sendBookingToStudio(env,lead,send)]){
   const calls=[];
   const result=await run((url,options)=>{
    calls.push([url,options.redirect]);
    return new Response(null,{status,headers:{Location:'https://untrusted.example.invalid/'}});
   });
   assert.deepEqual(result,{status:'failed',code:'route'});
   assert.deepEqual(calls,[[env.STUDIO_WEBSITE_INTAKE_URL,'manual']]);
  }
 }
});
