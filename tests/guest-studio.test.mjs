import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestGet} from '../functions/api/workshop-availability.js';
import {onRequestPost} from '../functions/api/lead.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';

const env={STUDIO_WEBSITE_INTAKE_TOKEN:'t'.repeat(40),STUDIO_WEBSITE_INTAKE_URL:'https://service.example.test/api/integrations/website-requests'};
const month=new Date(Date.now()+19800000).toISOString().slice(0,7);
const calendar=(suffix='',bindings=env)=>({request:new Request('https://site.example.test/api/workshop-availability?month='+month+suffix),env:bindings});

test('calendar returns dates and capacity flags only',async()=>{
 const date=month+'-02';
 const res=await onRequestGet(calendar('&tier=signature&people=2&extra=ignore'),async(url,init)=>{
  assert.equal(url.origin,new URL(env.STUDIO_WEBSITE_INTAKE_URL).origin);
  assert.equal(url.search,'?availability='+month+'&tier=signature&people=2');
  assert.equal(init.redirect,'manual');
  return Response.json({private:'test',days:[{date,status:'full',info:'private'},{date,status:'hidden'},{date:'invalid',status:'available'}]});
 });
 assert.deepEqual(await res.json(),{days:[{date,status:'full'}]});
});
test('calendar cannot claim availability if the private service is offline or unavailable',async()=>{
 for(const input of [calendar('&people=4'),calendar('&tier=staff'),calendar('',{}),calendar()]){
  const res=await onRequestGet(input,async()=>new Response('private',{status:302,headers:{Location:'https://example.test'}}));
  assert.ok(res.status>=400);assert.deepEqual(await res.json(),{days:[]});
 }
});
test('invalid, oversized or cross-site enquiries do not trigger delivery',async t=>{
 let calls=0;t.mock.method(globalThis,'fetch',()=>{calls++;return Response.json({})});
 for(const [headers,body,status] of [[{origin:'https://elsewhere.test'},'{}',403],[{'content-type':'text/plain'},'{}',415],[{},'{',400],[{},' '.repeat(33000),413]]){
  const request=new Request('https://site.example.test/api/lead',{method:'POST',headers:{'content-type':'application/json',...headers},body});
  assert.equal((await onRequestPost({request,env})).status,status);
 }
 assert.equal(calls,0);
});
test('published studio has pinned script hashes and no private routes or identities',{skip:!existsSync('dist/studio/client.html')},()=>{
 for(const path of ['index','client','designer']){
  const page=readFileSync('dist/studio/'+path+'.html','utf8');
  assert.doesNotMatch(page,/pages\.dev|\/staff\/|\/api\/|__Host-ring_staff|STUDIO_WEBSITE_INTAKE|\/studio\/booking-/);
  const head=page.slice(0,page.indexOf('</head>'));
  assert.match(head,/Content-Security-Policy/);
  for(const [,script] of page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)){
   assert.ok(head.includes("'sha256-"+createHash('sha256').update(script).digest('base64')+"'"));
  }
  if(path!=='index'){
   assert.match(page,/Book an appointment & get quote/);
   assert.match(page,/https:\/\/wa\.me\/94769012344\?text=/);
   assert.match(page,/Review and tap Send/);
  }
 }
});
