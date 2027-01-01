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

import {collectionModel} from '../public-studio/designer/collection-model.js';
import {RingSettings} from '../public-studio/designer/setting-catalog.js';
import {alloyPlan} from '../public-studio/lib/gold-alloys.js';

// The editor bundles these browser scripts in one scope. Load the model code
// without starting the UI and run the same stock calculation as the worker.
function loadSuggestions(){
 const source=name=>readFileSync(new URL('../public-studio/designer/'+name+'.js',import.meta.url),'utf8');
 const code=[
  ...['facets','render','silver-plan','setting-volume','ring-metal'].map(source),
  ...source('app').match(/^const (?:finishes|shapes|stones|newRing|ranges|usSizes|num)=.*$/gm),
  source('consult-plan').match(/^function stockTask\b.*?^}/ms)[0],
  'const stockRequest=stockTask;',
  source('assistant'),
  'return {parseBrief,suggestedDesigns,newRing,reviseRing};'
 ].join('\n;\n');
 return new Function('window','RS',code)({alloyPlan,collectionModel},RingSettings);
}
const {parseBrief,suggestedDesigns,newRing,reviseRing}=loadSuggestions();
async function fiveIdeas(text){
 const base=newRing(),items=await suggestedDesigns(parseBrief(text,base),base,()=>true);
 assert.equal(items.length,5,text);
 const models=items.map(({model})=>collectionModel(model));
 assert.ok(models.every(Boolean),text);
 assert.equal(new Set(models.map(m=>JSON.stringify(m))).size,5,text);
 return items;
}

test('ring ideas preserve the chosen metal, cut, dimensions and accents',async()=>{
 for(const {model:{c}} of await fiveIdeas('Thin 18K rose gold with a 5 × 3 mm pear ruby and two diamond accents')){
  assert.equal(c.metal,'rose');assert.equal(c.karat,18);assert.ok(c.width<2.5);
  assert.deepEqual(c.gems.map(g=>g.name),['Ruby','Diamond','Diamond']);
  const gem=c.gems[0];
  assert.deepEqual([gem.shape,gem.length,gem.width],['pear',5,3]);
 }
});
test('ring briefs distinguish total stone counts, side stones and exclusions',()=>{
 for(const [text,stone,count] of [
  ['two sapphires','Blue sapphire',2],['three diamonds','Diamond',3],
  ['plain band with a sapphire, no diamonds','Blue sapphire',1],
  ['round brilliant solitaire','Diamond',1],['hammered band without stones',undefined,0]
 ]){
  const brief=parseBrief(text,newRing());
  assert.equal(brief.stone,stone,text);
  assert.equal(brief.plain?0:1+brief.accentCount,count,text);
 }
});
test('stone-free suggestions respect strict silver limits and stop when superseded',async()=>{
 const text='Under 3 g silver, hammered twist without stones';
 for(const {model:{c},plan} of await fiveIdeas(text)){
  assert.ok(c.bare);assert.equal(c.style,'twist');assert.equal(c.finish,'hammered');
  assert.equal(c.metal,'silver');assert.ok(plan.ok&&plan.total<3);
 }
 const base=newRing();let current=true;
 const pending=suggestedDesigns(parseBrief(text,base),base,()=>current);
 current=false;
 assert.deepEqual(await pending,[]);
});

import {printRings} from '../public-studio/showroom/print-rings.js';
import {bookingLink,catalog,designReference,studioModel,workshopSelection} from '../src/utils/workshopDesigns.js';

test('every half-sheet ring keeps its own artwork, printed code and workshop tier',()=>{
 const packages=['essential','signature','ceremony'].map(key=>({key,name:key}));
 const cells=new Set();
 for(const [prefix,first,last,width] of [['',1,10,2],['S',1,150,2],['G',1,150,2],['F',1,200,3]]){
  for(let n=first;n<=last;n++){
   const code=prefix+String(n).padStart(width,'0');
   const item=printRings.find(r=>r.id===code);
   assert.ok(item?.name&&item.series,code);
   const cell=[item.image,item.row,item.col].join('/');
   assert.ok(!cells.has(cell)&&item.col<5&&item.row<item.rows,code);
   cells.add(cell);
   const key=item.stones===0?'essential':item.stones===1?'signature':'ceremony';
   if(prefix==='S'||prefix==='F'&&n<=100)assert.equal(key,'essential');
   if(prefix==='G'||prefix==='F'&&n>100)assert.notEqual(key,'essential');
   const url=studioModel(item);
   assert.equal(url,'/studio/#print-'+code);
   assert.ok(designReference(item).includes(url));
   const link=bookingLink(packages.find(pkg=>pkg.key===key),item,2);
   const selection=workshopSelection(link.query,packages,catalog);
   assert.equal(selection.pkg.key,key);
   assert.equal(selection.design,item);
   assert.equal(selection.makers,'2');
  }
 }
 assert.equal(cells.size,510);
 assert.equal(new Set(catalog.map(item=>item.id)).size,570);
 assert.deepEqual(packages.map(p=>printRings.filter(r=>r.package===p.key).length),[255,86,169]);
 assert.equal(workshopSelection({design:'../../wrong'},packages,catalog).design,null);
});

test('every organic proposal accepts independent follow-ups without replacing design details',async()=>{
 const items=await fiveIdeas('An organic silver ring with an oval blue sapphire');
 for(const {model} of items){
  const original=structuredClone(model);
  const edit=reviseRing('Make the left side slightly thicker, move the sapphire towards the edge and make the curves softer.',model);
  const cfg=edit.model.c;
  assert.deepEqual(model,original);
  assert.equal(edit.unmatched.length,0);
  assert.equal(cfg.zones.thickness[7],Number((original.c.thickness+.1).toFixed(2)));
  assert.equal(cfg.zones.thickness[1],null);
  assert.equal(cfg.zones.width[1],null);
  assert.equal(cfg.gems[0].name,'Blue sapphire');
  assert.ok(cfg.gems[0].seatWidth>0);
  assert.ok(cfg.style==='wave'?cfg.sweep>0&&cfg.sweep<3.4:cfg.liquid<original.c.liquid);
  assert.equal(cfg.gems[0].length,original.c.gems[0].length);
  for(const key of ['width','thickness','diameter','metal','karat','style','profile','finish','setting'])assert.equal(cfg[key],original.c[key]);
  assert.equal(edit.model.variant,model.variant);
  const second=reviseRing('3 mm wide, 1.3 mm thick, 18K rose gold, satin finish',edit.model).model.c;
  assert.deepEqual(second.gems,cfg.gems);
  assert.deepEqual(second.zones,cfg.zones);
  assert.deepEqual([second.width,second.thickness,second.metal,second.karat,second.finish],[3,1.3,'rose',18,'satin'])
 }
});

test('follow-up measurements, hidden attributes, placement checks and unsupported requests',async()=>{
 const {model}= (await fiveIdeas('Organic silver ring with 5 × 3 mm oval ruby and two diamond accents'))[0];
 model.c.engraving={text:'Private',seed:2,mark:'',style:'script'};
 model.c.nestCurve=Array.from({length:128},(_,n)=>Math.sin(n*Math.PI/64));
 const before=structuredClone(model);
 const {model:{c:edited},unmatched}=reviseRing('Right shoulder thicker by 0.15 mm, make the ruby smaller, US size 6.5 and add wings',model);
 assert.deepEqual(unmatched,['add wings']);
 assert.equal(edited.zones.thickness[1],Number((model.c.thickness+.15).toFixed(2)));
 assert.equal(edited.diameter,16.93);
 assert.deepEqual(edited.engraving,model.c.engraving);
 assert.deepEqual(edited.nestCurve,model.c.nestCurve);
 assert.deepEqual(edited.gems.slice(1),model.c.gems.slice(1));
 assert.equal(edited.gems[0].length,4.4);
 for(const bad of ['Do not change to rose gold','30 mm thick','width 0.5 mm','Move the sapphire left','Move the ruby 6 mm right','Add a dragon','11K white gold'])assert.throws(()=>reviseRing(bad,model),bad);
 assert.deepEqual(model,before)
});
