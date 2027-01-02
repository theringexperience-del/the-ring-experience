// Private, per-tab consultations. History entries only contain a random key.
// A share link is a separate, geometry-only snapshot with the visible engraving.
const shopName=document.documentElement.dataset.studioName||'The Ring Experience',shopPlace=document.documentElement.dataset.studioPlace||'Negombo · Sri Lanka';
const sessionPrefix=deskRole?'studio-pending:design:'+scope+':':'';
const modeURL=isGuided=>deskRole?location.pathname+(isGuided?'':'?advanced=1'):'/studio/'+(isGuided?'client':'designer');
const draftKey=sessionPrefix+'tre.consult.2',lifetime=45*60*1000;
let draftId='',slots=[{}],sideIndex=0,versions=[],loaded=false,draftTimer,expiry,storageWarning=false;
const ownRing=()=>({c:structuredClone(compact(c)),variant:currentHead()});
const currentSlot=()=>slots[sideIndex];
// Keep the local comparison with its undo step. Only edits to the current
// ring inherit the photo. No pixels enter saved drafts or shared models.
const referenceViews=new WeakMap(),referenceSteps=new WeakMap();
function syncReference(){
 const slot=currentSlot(),step=trail[position];
 if(!step)return;
 if(referenceSteps.has(step))referenceViews.set(slot,referenceSteps.get(step));
 else referenceSteps.set(step,referenceViews.get(slot))
}
function remember(){
 if(!loaded)return;
 Object.assign(currentSlot(),{model:ownRing(),trail,position,unit:sizeUnit})
}
function fillModel(model){
 const saved=cleanPass({rings:[model]}).rings[0];
 if(saved.c.bare){
  try{saved.c.gems=cleanPass({rings:[{...model,c:{...model.c,bare:false,setting:undefined}}]}).rings[0].c.gems}catch{saved.c.gems=newRing().gems}
 }
 for(const g of saved.c.gems)g.name=stones.find(([name])=>name===g.name)?.[0]||stones.find(([,color])=>color===g.color.toLowerCase())?.[0]||'Custom stone';
 return saved
}
function placeRing(model){
 const restored=fillModel(model);
 // Switching rings reloads the same slot, even if validation rebuilds it.
 if(model!==currentSlot().model)referenceViews.delete(currentSlot());
 c=restored.c;v=activeHead=restored.variant;
 collectionMode=organicStyles.includes(c.style)?'natural':'settings';
 rack=null;liveField=null;stageKey=null;
}
function loadSlot(){
 clearJob();
 const s=currentSlot();
 placeRing(s.model);
 if(['diameter','circ','us'].includes(s.unit))sizeUnit=s.unit;
 if(s.trail?.[s.position]){
  trail=s.trail;position=s.position;
  const item=trail[position];
  activeHead=item.head;lastBand=item.band;collectionMode=item.group;rack=item.rack
 }
}
function stored(){
 try{
  const db=JSON.parse(sessionStorage.getItem(draftKey));
  return Array.isArray(db)?db.filter(t=>t&&Date.now()-t.time<lifetime):[]
 }catch{return []}
}
function flushDraft(){
 clearTimeout(draftTimer);
 if(!loaded)return;
 remember();
 try{
  const others=stored().filter(t=>t.id!==draftId).slice(0,4);
  for(const span of [25,7,0]){
   const rings=slots.map(s=>{
    const start=Math.max(0,(s.position||0)-span);
    const steps=span?s.trail?.slice(start,start+span+6).map(({cfg,head,group,band})=>({cfg:compact(cfg),head,group,band})):[];
    return {model:s.model,steps,at:s.position-start,unit:s.unit,goal:s.goal,pkg:s.pkg,gold:s.gold,source:s.source,market:s.market}
   });
   const item={id:draftId,time:Date.now(),mode:guided?'client':'designer',rings,versions,sideIndex};
   try{sessionStorage.setItem(draftKey,JSON.stringify([item,...(span?others:[])]));return}catch{others.pop()}
  }
  throw Error()
 }catch{if(!storageWarning){storageWarning=true;toast('Draft storage unavailable. Use Share to keep this ring.')}}
}
function recover(item){
 if(!item||![1,2].includes(item.rings?.length))return;
 const models=item.rings.map(s=>{
  const model=fillModel(s.model),steps=(s.steps||[]).slice(-32).map(t=>{
   const head=[0,1,2,3].includes(t.head)?t.head:null;
   const cfg=fillModel({c:t.cfg,variant:head??0}).c,group=t.group==='natural'?'natural':'settings';
   return {cfg,head,group,band:Object.hasOwn(R.styles,t.band)?t.band:'classic',rack:null,key:JSON.stringify([head,group,compact(cfg),null])}
  });
  return {model,trail:steps,position:Number.isInteger(s.at)?s.at:0,unit:s.unit,goal:Number.isFinite(s.goal)?s.goal:null,pkg:s.pkg,gold:s.gold,source:workshopSource(s.source),market:marketRef(s,model.c)?s.market:null}
 });
 const old=(item.versions||[]).slice(0,12).map(row=>({name:String(row.name).slice(0,44),model:fillModel(row.model)}));
 slots=models;sideIndex=slots.length===2&&item.sideIndex===1?1:0;versions=old;loadSlot();return true
}
function endConsult(){
 loaded=false;clearTimeout(draftTimer);clearTimeout(expiry);
 try{sessionStorage.removeItem(draftKey);jewelleryShelf(sessionPrefix).clear();sessionStorage.removeItem(sessionPrefix+'studio.shortlist');sessionStorage.removeItem('tre.studio.quote.v1');sessionStorage.removeItem(sessionPrefix+'studio.mounts')}catch{}
 disposeGuide();document.documentElement.replaceChildren();location.replace(studioExtras?.home||'/studio/')
}
let lastTouch=0;
function resetExpiry(){
 if(!loaded||Date.now()-lastTouch<10000)return;
 lastTouch=Date.now();clearTimeout(expiry);expiry=setTimeout(endConsult,lifetime)
}
function consultChanged(){
 if(!loaded)return;
 syncReference();
 clearTimeout(draftTimer);draftTimer=setTimeout(flushDraft,260);
 $('vPair').textContent=slots.length===1?'Pair rings':'Ring '+(sideIndex?'B':'A')+' ⇄';
 $('vTogether').hidden=slots.length<2;
 $('vVersions').title=versions.length+' saved in this session';
 if(typeof updatePlanning==='function')updatePlanning();
 if(typeof editionChanged==='function')editionChanged()
}
function newConsultRing(){
 history.replaceState({consult:draftId},'',modeURL(guided));
 slots[sideIndex]={};
}
let receivedQuote=false,planVisit=false;
function finishOpening(){
 loaded=true;resetExpiry();if(typeof startEdition==='function')startEdition();studioExtras?.install();consultChanged();
 if(!deskRole&&slots.some(s=>s.market)){
  checkMarket();
  if(marketRef(currentSlot(),c))toast('Gem Lab stone added. The studio will confirm price and availability.')
 }
 if((receivedQuote||planVisit)&&!deskRole)workshopRequest(receivedQuote).catch(fail)
}
// Reuse the live controls, including their values and event handlers, across rotations.
function installMobilePanels(){
 const gallery=$('gallery');
 const panels=[['tools','sliders','Edit'],['size','side','Size'],['ideas','cube','Compare'],['session','bookmark','Session']];
 gallery.dataset.sheet='tools';
 gallery.insertAdjacentHTML('beforeend','<div id="edRail" role="group" aria-label="Design panels">'+
  panels.map(([key,icon,title])=>'<button data-sheet="'+key+'" aria-pressed="'+(key==='tools')+'">'+I(icon)+title+'</button>').join('')+'</div>');
 const rail=$('edRail');
 rail.onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const bad=invalidMeasurement();
  if(bad&&gallery.dataset.sheet==='size'){bad.reportValidity();return}
  gallery.dataset.sheet=b.dataset.sheet;
  for(const button of rail.children)button.setAttribute('aria-pressed',String(b===button));
  $('edTray').scrollTop=0;
 };
 layoutDock()
}
function layoutDock(){
 if(guided)return;
 const dock=$('edPro')||$('vDock');
 if(!dock)return;
 const rail=$('edRail');
 if(rail){
  const tray=$('edTray'),gallery=$('gallery');
  // A cached older desktop stylesheet still needs the original unwrapped layout.
  const useTray=phone.matches||getComputedStyle(gallery).getPropertyValue('--editor-tray').trim()==='1';
  if(useTray&&!tray){
   rail.insertAdjacentHTML('beforebegin','<section id="edTray" aria-label="Design controls"></section>');
   $('edTray').append($('sizing'),$('clientGuide'),$('vReview'),gallery.querySelector('.mobileControls'),$('comparison'),$('variants'),gallery.querySelector('.after'))
  }else if(!useTray&&tray)tray.replaceWith(...tray.children)
 }
 if(phone.matches&&$('design').classList.contains('editing'))$('workStage').after(dock);
 else if(phone.matches&&$('edTray'))$('edTray').prepend(dock);
 else $('workStage').before(dock)
}
function installDock(){
 const guide=document.createElement('button');
 guide.id='vShortGuide';guide.setAttribute('aria-label','Open making guide');guide.setAttribute('aria-haspopup','dialog');
 guide.append($('clientGuide').querySelector('svg').cloneNode(true),'Guide');
 guide.onclick=()=>$('clientGuide').click();$('homeView').before(guide);
 const dock=$('vDock'),panes=['bandMenu','gemSection','metals','finishes','profiles'].map(id=>$(id).closest('section'));
 function fold(pane,on){
  pane.classList.toggle('vFold',on);
  pane.querySelector('.vFoldBtn').setAttribute('aria-expanded',String(!on))
 }
 for(const pane of panes){
  const h=pane.querySelector('h3'),label=h.textContent;
  h.innerHTML='<button class="vFoldBtn" aria-expanded="true">'+esc(label)+'</button>';
  h.firstChild.onclick=()=>fold(pane,!pane.classList.contains('vFold'))
 }
 function reveal(index){
  mobilePanel(true);
  panes.forEach((p,i)=>fold(p,i!==index&&!(index===3&&i===4)));
  const section=panes[index];
  if(phone.matches){$('panel').scrollTop=0;$('panel').classList.add('vFocused')}
  else section.scrollIntoView({block:'nearest'});
  section.querySelector('button')?.focus({preventScroll:true})
 }
 dock.innerHTML=['Shape','Metal','Stones','Sculpt','Engrave','Finish'].map((name,i)=>'<button data-tool="'+name+'">'+I(['cube','side','gem','sculpt','pen','sliders'][i])+'<span>'+name+'</span></button>').join('');
 dock.onclick=e=>{
  const key=e.target.closest('button')?.dataset.tool;
  if(!key||invalidPlan())return;
  ({Shape:stylePicker,Metal:()=>reveal(2),Stones:()=>reveal(1),Sculpt:()=>$('sculptBand').click(),Engrave:()=>engraveRing(),Finish:()=>reveal(3)})[key]();
 };
 for(const b of document.querySelectorAll('.mobileControls button,.done'))b.addEventListener('click',()=>{$('panel').classList.remove('vFocused');panes.forEach(p=>fold(p,false))});
 $('vReview').after(document.querySelector('.mobileControls'));
 const heading=document.querySelector('.bar .brand small');
 if(heading)heading.textContent=shopName.toUpperCase()+'  /  8.0';
 document.querySelector('.bar [data-do=new]').title='Start over';
 $('vShare').title='Share or open an editable ring file';
 layoutDock()
}
function renderPair(items){
 return '<div class="vPairGrid">'+items.map(({model,name},i)=>{
  const m=model.c,p=metalFor(m,model.variant);
  return '<article><canvas width="410" height="296" aria-label="'+esc(name)+'"></canvas><b>'+esc(name)+'</b><span>'+esc(styleName(m))+' · '+esc(metalName(m))+'</span><span>'+m.width+' × '+m.thickness+' mm · Ø '+m.diameter+'</span><span>'+esc(profileName(m))+' · '+esc(finishes[m.finish])+'</span><span>'+esc(m.bare?'Band only':RS.label(m,model.variant))+'</span>'+(m.engraving?'<span>'+esc(engravingLabel(m))+'</span>':'')+(p?.ok?'<span>Prepare ≈ '+grams(p.total)+(p.needsMounting?' · band only':'')+'</span>':'')+'<button class="secondary" data-edit-ring="'+i+'">Edit '+(i?'B':'A')+'</button></article>'
 }).join('')+'</div>'
}
function previews(items){
 const canvases=Array.from(modal.querySelectorAll('canvas:not(#sevenTogether)'));
 const render=async()=>{
  for(const [i,t] of canvases.entries()){
   if(!t.isConnected)return;
   const {c:cfg,variant:v}=items[i].model;
   try{await StudioDisplay.exportView(t,{cfg,v},viewData[0],{current:()=>t.isConnected})}catch{t.replaceWith('Preview unavailable')}
  }
 };render()
}
function pairRings(){
 if(invalidPlan())return;
 remember();
 if(slots.length===1){
  show(title('Design a pair')+'<p>Keep this ring as A. Start a second ring and compare them together. You can edit either ring at any time.</p><div class="vRow"><button class="secondary" id="vBlank">Plain band</button><button class="primary" id="vMatch">Match this ring</button></div>','vDialog');
  function add(match){
   const s=currentSlot();
   slots.push(match?{model:structuredClone(s.model),pkg:s.pkg,goal:s.goal}:{model:{c:{...newRing(),bare:true},variant:0}});
   switchRing(1)
  }
  $('vBlank').onclick=()=>add(false);$('vMatch').onclick=()=>add(true);return
 }
 const items=slots.map((s,i)=>({name:'Ring '+(i?'B':'A')+(sideIndex===i?' · editing':''),model:s.model}));
 show(title('Your pair')+renderPair(items)+sevenPairPanel()+'<button class="link" id="vUnpair">Keep only ring '+(sideIndex?'B':'A')+'</button>','vDialog');
 previews(items);sevenPairView();
 modal.querySelectorAll('[data-edit-ring]').forEach((b,i)=>b.onclick=()=>switchRing(i));
 $('vUnpair').onclick=()=>{
  show(title('Remove the other ring?')+'<p>This also clears its undo history. Saved versions stay available.</p><div class="vRow"><button id="vCancelPair">Back</button><button id="vConfirmPair" class="primary">Remove other ring</button></div>','vDialog');
  $('vConfirmPair').onclick=()=>{slots=[currentSlot()];sideIndex=0;consultChanged();close()};
  $('vCancelPair').onclick=pairRings
 }
}
function switchRing(i){
 remember();sideIndex=i;loadSlot();mobilePanel(false);redraw();close();window.scrollTo(0,0)
}
function saveJewelleryBox(both=false,customName=''){
 if(invalidPlan())return false;
 remember();
 try{
  const items=(both?slots:[currentSlot()]).map(s=>({
   title:customName.trim()||styleName(s.model.c)+' · '+s.model.c.width+' mm',
   model:s.model,package:s.pkg,market:marketRef(s,s.model.c)
  }));
  jewelleryShelf(sessionPrefix).add(items);
  return true
 }catch(error){toast(error.message);return false}
}
function saveVersion(){
 if(invalidPlan())return;
 show(title('Save a version')+'<label>Version name<input id="vName" maxlength="44" autocomplete="off"></label><p>Up to 12 versions stay in this tab until you end the session. Choose Keep on device in the Jewellery Box to keep saved rings between visits.</p><label class="vBoxOption"><input type="checkbox" id="vAlsoBox" style="width:auto;display:inline-block;margin-right:7px;accent-color:#613d25">Also save this ring to Jewellery Box</label><button class="primary" id="vKeep">Save version</button>','vDialog');
 const name=$('vName');name.value=styleName(c)+' · '+c.width+' mm';name.select();
 name.onkeydown=e=>{if(e.key==='Enter')$('vKeep').click()};
 $('vKeep').onclick=()=>{
  const include=$('vAlsoBox').checked;
  if(include&&!saveJewelleryBox(false,name.value))return;
  versions.unshift({model:ownRing(),name:name.value.trim()||styleName(c)});
  versions.length=Math.min(versions.length,12);consultChanged();flushDraft();close();toast(include?'Saved to Versions and Jewellery Box':'Saved to Versions')
 }
}
function restoreVersion(item){
 placeRing(item.model);mobilePanel(false);redraw();close();window.scrollTo(0,0);toast('Editing a copy. Undo returns to your previous ring.')
}
function showVersions(){
 if(invalidPlan())return;
 const rows=[{name:'Current ring',model:ownRing()},...versions];
 show(title('Versions')+'<p>'+(!versions.length?'Save a version to compare it with your next edit.':'Compare two rings or reopen a version to edit it.')+'</p><div class="vRows">'+rows.map(({model:m,name},i)=>'<div><canvas width="190" height="135"></canvas><label><input type="checkbox" value="'+i+'" '+(i<2?'checked':'')+'><span>'+esc(name)+'<small>'+esc(metalName(m.c))+' · '+m.c.width+' mm</small></span></label>'+(i?'<button class="link" data-version="'+i+'">Edit</button>':'')+'</div>').join('')+'</div><div class="vRow"><button class="secondary" id="vRecord">Save current</button><button class="primary" id="vCompare" disabled>Compare</button></div><button class="secondary" id="vBoxSave">Save '+(slots.length===2?'both rings ':'')+'to Jewellery Box</button><p>'+(jewelleryShelf(sessionPrefix).kept()?'Your Jewellery Box is saved on this device.':'Saved designs and engravings stay in this tab for 45 minutes.')+(deskRole?'':' <a href="/studio/#saved" style="color:inherit;text-decoration:underline">Open Jewellery Box</a>')+'</p>','vDialog');
 previews(rows);
 const checks=[...modal.querySelectorAll('input')];
 const selected=()=>checks.filter(b=>b.checked).map(b=>rows[b.value]);
 const update=()=>{$('vCompare').disabled=selected().length!==2};
 checks.forEach(b=>b.onchange=()=>{if(selected().length>2){checks.find(x=>x.checked&&x!==b).checked=false}update()});update();
 $('vRecord').onclick=saveVersion;
 $('vBoxSave').onclick=()=>{if(saveJewelleryBox(true)){close();toast('Saved to Jewellery Box')}};
 for(const b of modal.querySelectorAll('[data-version]'))b.onclick=()=>restoreVersion(rows[b.dataset.version]);
 $('vCompare').onclick=()=>{
  const items=selected();
  show(title('Compare versions')+renderPair(items)+'<button class="link" id="vBackVersions">All versions</button>','vDialog');
  $('vBackVersions').onclick=showVersions;previews(items);
  modal.querySelectorAll('[data-edit-ring]').forEach((b,i)=>b.onclick=()=>restoreVersion(items[i]))
 }
}
async function startConsultation(){
 // A fresh client starts with a plain band. Explicit setting demos, shared
 // geometry, samples and saved drafts can still open their own stones.
 const query=new URLSearchParams(location.search);
 c.bare=!query.has('settings');
 const shared=location.hash.startsWith('#ring=')?location.hash.slice(6):null;
 const resume=location.hash==='#resume'&&stored()[0]?.id;
 draftId=resume||(!shared&&history.state?.consult)||crypto.randomUUID();
 history.replaceState({consult:draftId},'',shared?modeURL(guided):location.pathname+location.search);
 installDock();
 $('vVersions').onclick=showVersions;$('vSave').onclick=saveVersion;
 $('vPair').onclick=$('vTogether').onclick=pairRings;
 $('vFinish').onclick=()=>{
  show(title('End this session?')+'<p>This clears your ring drafts, versions and Jewellery Box in this tab. Use Share first to keep an editable copy.</p><div class="vRow">'+action('close','Keep editing','','secondary')+'<button class="primary" id="vEnd">Clear and finish</button></div>','vDialog');
  $('vEnd').onclick=endConsult
 };
 $('vShare').onclick=()=>{if(!invalidPlan())shareDesign().catch(fail)};
 $('vTry').onclick=()=>{if(!invalidPlan())tryOn()};
 if(typeof installPlanning==='function')installPlanning();
 window.addEventListener('storage',e=>{if(!deskRole&&e.key==='tre-studio-handoff')endConsult()});
 window.addEventListener('pagehide',()=>{flushDraft();disposeGuide()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flushDraft();else if(loaded&&Date.now()-lastTouch>=lifetime)endConsult()});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 window.addEventListener('popstate',e=>{
  if(!location.hash&&e.state?.consult&&e.state.consult!==draftId){flushDraft();location.reload()}
 });
 window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#ring='))location.reload()});
 for(const event of ['pointerdown','keydown','input'])document.addEventListener(event,resetExpiry,{passive:true});
 if(shared!==null){
  try{
   const decoded=await decodePass(shared);
   const quote=query.get('quote')==='1';
   slots=decoded.rings.map((model,i)=>({model,pkg:model.package,source:quote?workshopSource(query.get(i?'pair':'design')):''}));
   sideIndex=decoded.active;loadSlot();
   if(!deskRole)slots.forEach((s,i)=>{
    const code=query.get(i===sideIndex?'stone':'otherStone');
    if(/^GL-[A-F0-9]{12}$/.test(code)&&!s.model.c.bare)s.market={code,shape:marketShape(s.model.c)}
   });
   receivedQuote=quote;planVisit=!quote&&query.get('plan')==='1';return
  }catch{throw Error('This shared design could not be opened. Ask for the full link or a new copy.')}
 }
 try{if(recover(stored().find(t=>t.id===draftId)))return}catch{slots=[{}];sideIndex=0;versions=[];clearJob()}
 const starter=query.get('package');
 if(starter==='ceremony'||starter==='signature'||starter==='essential'){
  const {cfg,v:variant}=sevenPackage(starter,c);
  placeRing({c:cfg,variant});slots[0].pkg=starter;
  return
 }
 const model=await window.openClientRing(newRing,stones);
 if(model){
  placeRing(model);slots[0].source=workshopSource(query.get('id')||query.get('sample'));
  const preset=window.starterDesign?.(query.get("id"));if(preset?.package)slots[0].pkg=preset.package;
  const pair=window.starterDesign?.(new URLSearchParams(location.search).get('pair'));
  if(pair)slots.push({model:fillModel(pair.model),source:workshopSource(pair.id)})
 }
}
