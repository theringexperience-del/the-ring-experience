import test from 'node:test';
import assert from 'node:assert/strict';
import {sendBookingToStudio} from '../functions/api/studio-booking.js';
const env={STUDIO_WEBSITE_INTAKE_URL:'https://studio.example.test/api/integrations/website-requests',STUDIO_WEBSITE_INTAKE_TOKEN:'fixture-token'};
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
 assert.equal(calls[0].r.redirect,'error');
 assert.equal(calls[0].r.headers.Authorization,'Bearer fixture-token');
 assert.deepEqual(await sendBookingToStudio(env,{...lead,source:'contact'},()=>assert.fail()),{status:'not-a-booking'});
});
test('bad or absent config does not contact another host and failures are explicit',async()=>{
 assert.deepEqual(await sendBookingToStudio({},lead,()=>assert.fail()),{status:'disabled'});
 assert.deepEqual(await sendBookingToStudio({...env,STUDIO_WEBSITE_INTAKE_URL:'http://studio.example.test/api/integrations/website-requests'},lead,()=>assert.fail()),{status:'failed'});
 assert.deepEqual(await sendBookingToStudio(env,{...lead,source:'our-offers'},()=>new Response('',{status:401})),{status:'failed'});
});
