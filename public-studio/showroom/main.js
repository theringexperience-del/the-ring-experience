import {liveWave} from './together.js';
import {mountWave} from './wave.js';
import {collectionTabs,mountPrints,printRoute,suggestPrints} from './print-gallery.js';
import '../designer/facets.js';
import {mountMetal} from './metals.js';
import {installStudio} from './install.js';
import {RingSettings} from '../designer/setting-catalog.js';
import {samples} from './samples.js';
import {collectionModel} from '../designer/collection-model.js';


import {categoryBar,resolvePiece,designUrl,mountPiece,firstPiece,miniature} from './pieces.js';
import {pieces,defaultPiece,toRing} from './piece-model.js';
import {pair,hashFor,scene} from './sets.js';

const $=id=>document.getElementById(id),root=$('stage');
const metal=c=>c.metal==='silver'?'925 sterling silver':c.karat+'K '+c.metal+' gold';
const scope=false,prefix='';
const draftKey=prefix+'tre.consult.2',pickKey=prefix+'studio.shortlist';
// Only navigation targets the staff editor. Share always builds a public URL.
function editor(mode,fields){
 const query=new URLSearchParams(fields);

 const search=query.toString();
 return ('/studio/'+mode)+(search?'?'+search:'')
}
const url=item=>editor($('openMode')?.value==='client'?'client':'designer',{id:item.id});
let disconnect=()=>{},draftTimer,pieceSession,waveSession;
const handheld=matchMedia('(max-width:760px), (max-height:520px) and (orientation:landscape) and (max-width:1000px)');
// Safari can update the visible viewport before it updates layout units.
// Keep one height for the whole shell and leave pinch zoom to the browser.
const viewport=window.visualViewport,standalone=matchMedia('(display-mode: standalone)');
let viewportFrame=0;
function measureStudio(){
 viewportFrame=0;
 const style=document.documentElement.style;
 if(viewport&&Math.abs(viewport.scale-1)>.01)return;
 let height=viewport?.height||window.innerHeight;
 const editing=document.activeElement?.matches('input,textarea,[contenteditable=true]');
 if(!editing&&(navigator.standalone||standalone.matches)){
  height=Math.max(height,window.innerHeight);
  // On an edge-to-edge iPhone home-screen launch WebKit may subtract the
  // status bar even though the shell is already padding for that inset.
  if(navigator.standalone&&screen.width===innerWidth&&screen.height>height){
   const bodyStyle=getComputedStyle(document.body);
   const top=parseFloat(bodyStyle.paddingTop),bottom=parseFloat(bodyStyle.getPropertyValue('--home-inset'))||0;
   // Some launches report just the rectangle between BOTH safe areas.
   const gap=screen.height-height;
   if(top>0&&(Math.abs(gap-top)<=2||Math.abs(gap-top-bottom)<=2))height=screen.height
  }
 }
 const typing=handheld.matches&&editing&&document.activeElement.matches('[data-mm]')&&height<Math.min(580,screen.height*.78);
 if(typing){
  document.body.dataset.keyboard='open';
 }else delete document.body.dataset.keyboard;
 const next=Math.round(height)+'px';
 if(height>0&&style.getPropertyValue('--studio-height')!==next)style.setProperty('--studio-height',next)
 if(typing)document.activeElement.closest('.jwEntry')?.scrollIntoView({block:'center',inline:'nearest'})
}
function resizeStudio(){
 if(!viewportFrame)viewportFrame=requestAnimationFrame(measureStudio)
}
measureStudio();
viewport?.addEventListener('resize',resizeStudio);
for(const event of ['resize','orientationchange','pageshow','focusin','focusout'])window.addEventListener(event,resizeStudio);
document.addEventListener('visibilitychange',resizeStudio);
standalone.addEventListener('change',resizeStudio);
handheld.addEventListener('change',resizeStudio);
let ringIndex=0,previewMetal,daylight=false;
const recentPieces=new Map(),favourites=new Map();
// A shortlist contains only public catalogue ids, scoped to this tab.
let picks=new Set();
try{
 const saved=JSON.parse(localStorage.getItem(pickKey)||'null');
 if(saved?.until>Date.now()&&Array.isArray(saved.ids))picks=new Set(saved.ids.slice(0,48))
}catch{}
function persistPicks(){
 try{
  if(picks.size)localStorage.setItem(pickKey,JSON.stringify({ids:[...picks],until:Date.now()+45*60000}));
  else localStorage.removeItem(pickKey)
 }catch{}
}
function endDraft(){
 recentPieces.clear();favourites.clear();picks.clear();persistPicks();
 clearTimeout(draftTimer);
 try{sessionStorage.removeItem(draftKey);sessionStorage.removeItem(prefix+'studio.mounts')}catch{}
 $('draft').hidden=true;$('saveFeature')?.setAttribute('aria-pressed','false')
}
function refreshDraft(){
 clearTimeout(draftTimer);
 try{
  const item=JSON.parse(sessionStorage.getItem(draftKey))?.[0];
  const left=item?.time+45*60*1000-Date.now();
  if(!item){$('draft').hidden=true;return}
  if(!(left>0)){endDraft();return}
  $('draft').hidden=false;$('draft').querySelector('a').href=editor(item.mode==='client'?'client':'designer')+'#resume';draftTimer=setTimeout(endDraft,left)
 }catch{endDraft()}
}
$('endDraft').onclick=()=>{if(confirm('Clear all drafts and versions in this tab?'))endDraft()};
refreshDraft();
// Only the explicit Share design action includes validated jewellery parameters.
const shareBox=$('studioShare'),shareUrl=$('studioUrl'),shareNote=$('shareNote');
const publicUrl=new URL('/studio/?mode=client',location.origin).href;
const download=!scope&&document.querySelector('link[rel="manifest"]')&&installStudio($('shareStudio'),standalone,publicUrl);
const sharedInfo=shareBox.querySelector('p'),intro=sharedInfo.textContent;
function share(item,wave){
 shareUrl.value=item?designUrl(item):publicUrl;
 $('shareTitle').textContent=item?'Share design':'Share Design Studio';
 sharedInfo.textContent=item?'Anyone with this link can open and edit their own copy. It includes only the jewellery design.':intro;
 shareBox.querySelector('label').textContent=item?'Editable design link':'Client Studio link';
 const printed=!item&&printRoute(location.hash.slice(1))?.item;
 if(printed){
  shareUrl.value=publicUrl+'#print-'+printed.id;
  $('shareTitle').textContent='Share '+printed.name;
  sharedInfo.textContent='This link opens the printed design and its workshop package.';
  shareBox.querySelector('label').textContent='Design link · '+printed.id
 }
 if(wave){
  shareUrl.value=publicUrl+wave;
  $('shareTitle').textContent='Share your rings';
  sharedInfo.textContent='Anyone with this link can edit their own copy of the pair. Only the curves, metals and stone choices are included.';
  shareBox.querySelector('label').textContent='Editable pair link'
 }
 shareNote.textContent='';
 $('nativeStudio').hidden=typeof navigator.share!=='function';
 shareBox.showModal()
}
$('shareStudio').onclick=()=>waveSession?waveSession.share():pieceSession&&handheld.matches?pieceSession.share():share();
$('closeShare').onclick=()=>shareBox.close();
shareUrl.onclick=()=>shareUrl.select();
$('copyStudio').onclick=async()=>{
 try{
  await navigator.clipboard.writeText(shareUrl.value);
  shareNote.textContent='Link copied.'
 }catch{
  shareUrl.focus();shareUrl.select();
  shareNote.textContent='Select Copy to keep this link.'
 }
};
$('nativeStudio').onclick=async()=>{
 try{
  await navigator.share({title:'Design Studio',url:shareUrl.value});
  shareBox.close()
 }catch(error){
  if(error.name!=='AbortError')shareNote.textContent='Use Copy link to share.'
 }
};
// Keep the controls above the device inset and use the same links and drafts
// across rotations. Only the active tool scrolls when its content is long.
const menu=$('studioMenu'),back=$('mastBack'),workspace=null;
const tabs=[...document.querySelectorAll('.mast nav a')];
// Switch tools without reloading the app or losing the selected ring.
tabs[0].href='#';tabs[1].href='#collection';
$('shareStudio').before($('draft'));
// Re-tapping the current destination brings its search or heading back.
for(const tab of tabs)tab.addEventListener('click',e=>{
 if(tab.hash===location.hash&&!e.metaKey&&!e.ctrlKey){
  e.preventDefault();root.scrollTop=0
 }
});
function syncMast(){
 const mobile=handheld.matches;
 const home=root.classList.contains('homePage');
 const piece=root.classList.contains('piecePage');
 const wave=root.classList.contains('wavePage');
 document.body.classList.toggle('inWave',wave);
 const brand=document.querySelector('.mast .brand');
 if(!brand.dataset.destination){
  brand.dataset.destination=brand.getAttribute('href');
  brand.dataset.homeLabel=brand.getAttribute('aria-label')
 }
 brand.href=wave?'#tools':brand.dataset.destination;
 brand.setAttribute('aria-label',wave?'Design Studio tools':brand.dataset.homeLabel);
 brand.onclick=wave?e=>{e.preventDefault();$('moreStudio').click()}:null;
 document.body.classList.toggle('inPiece',piece);
 document.body.classList.toggle('inHome',home);
 back.hidden=home;
 back.href=home?'/':'#';
 back.setAttribute('aria-label',home?'Back to The Ring Experience':'Back to Design Studio');
 $('shareStudio').setAttribute('aria-label',wave||mobile&&piece?'Share design':'Share Design Studio');
 if(wave){
  back.hidden=false;
  back.href=workspace?.href||'/';
  back.setAttribute('aria-label',workspace?'Back to workspace':'Back to The Ring Experience')
 }
}
handheld.addEventListener('change',syncMast);
$('dismissMenu').onclick=()=>menu.close();
menu.onclick=e=>{if(e.target===menu){
 const b=menu.getBoundingClientRect();
 if(e.clientY<b.top||e.clientX<b.left||e.clientX>b.right||e.clientY>b.bottom)menu.close()
}};
$('moreStudio').onclick=()=>{
 const links=$('moreLinks');links.replaceChildren();
 function row(label,to){
  const link=document.createElement(typeof to==='string'?'a':'button');
  if(typeof to==='string')link.href=to;
  link.textContent=label;
  link.onclick=()=>{menu.close();if(typeof to==='function')to()};
  links.append(link);
 }
 if(!$('draft').hidden)row('Resume design',$('draft').querySelector('a').href);
 if(download&&!download.hidden)row('Download app',()=>download.click());
 if(pieceSession)row('Share Design Studio',()=>share());
 if(!waveSession)row('Design together','#');
 row('Describe a ring',editor('client',{ideas:1}));
 row('Use a reference photo',editor('client',{reference:1}));
 row('Draw your ring',editor('client',{draw:1}));
 row('Browse 3D designs','#collection');
 row('Start with a single ring','#tools');
 row('Guided editor',editor('client'));
 row('Advanced editor',editor('designer'));
 row('Gold mix','#gold');
 row('Silver guide','#silver');
 if($('surprise'))row('Surprise me',()=>$('surprise').click());
 row('Printed designs','#prints');
 row('Matching sets','#sets');
 row('Explore workshops','/ouroffers/');
 row('The Ring Experience','/');
 if(!$('draft').hidden)row('End design session',()=>$('endDraft').click());
 menu.showModal();
};
function togglePick(id){
 if(picks.has(id))picks.delete(id);
 else if(picks.size<48)picks.add(id);
 else return false;
 persistPicks();return true
}
// Follow the real layout box, including split view and browser chrome changes.
// Window resize also catches a switch to a display with a different pixel ratio.
function onLayout(element,update){
 const observer=window.ResizeObserver&&new ResizeObserver(update);
 observer?.observe(element);
 window.addEventListener('resize',update);
 return ()=>{observer?.disconnect();window.removeEventListener('resize',update)}
}
// Each featured card is the actual editable design, including the two
// different sizes of stone. No gallery photos or remote assets are needed.
function featureSets(container){
 const rail=document.createElement('section');
 rail.className='jwCollection allSets';
 rail.innerHTML='<div><h1>Matching sets</h1><span>Choose a pendant and earring set to edit.</span></div>';
 const pending=[];
 const ids=Object.keys(pieces.pendant.styles).filter(id=>Object.hasOwn(pieces.earrings.styles,id));
 for(const id of ids){
  const item=pair(defaultPiece('pendant',id));
  const link=document.createElement('a');
  link.href='#'+hashFor(item);
  link.innerHTML='<canvas width="432" height="224" aria-hidden="true"></canvas><span>'+pieces.pendant.styles[id]+'</span>';
  pending.push(()=>miniature(link.firstChild,item));rail.append(link)
 }
 container.append(rail);
 let frame=0;
 function next(){
  if(!rail.isConnected||!pending.length)return;
  try{pending.shift()()}catch{}
  if(pending.length)frame=requestAnimationFrame(next)
 }
 const seen=window.IntersectionObserver&&new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){seen.disconnect();frame=requestAnimationFrame(next)}
 },{rootMargin:'150px'});
 if(seen)seen.observe(rail);else frame=requestAnimationFrame(next);
 return ()=>{seen?.disconnect();cancelAnimationFrame(frame)}
}
function home(){
 root.replaceChildren($('home').content.cloneNode(true));
 root.prepend(categoryBar('ring'));
 const canvas=$('feature');
 const motion=handheld.matches?window.ringMotion(480,320):window.ringMotion(720,480);
 let index=ringIndex,angle,drag,frame,orbit,model,settle,quickPending;
 const viewer=canvas.parentElement;
 const saved=$('saveFeature'),light=$('switchLight');
 const count=$('featureCount');
 const position=()=>String(index+1).padStart(2,'0')+'  /  '+samples.length;
 function syncSaved(){
  const item=samples[index];
  saved.setAttribute('aria-pressed',String(picks.has(item.id)));
  saved.setAttribute('aria-label','Shortlist '+item.title)
 }
 saved.onclick=()=>{
  if(!togglePick(samples[index].id)){
   count.textContent='Shortlist full';return
  }
  count.textContent=position();syncSaved()
 };
 function updateLight(){
  viewer.classList.toggle('daylight',daylight);
  light.setAttribute('aria-pressed',String(daylight));
 }
 light.onclick=()=>{daylight=!daylight;updateLight();draw(true)};
 updateLight();
 const alloys=[...root.querySelectorAll('[data-alloy]')];
 function chooseAlloy(){
  const sample=samples[index];
  previewMetal=model.metal;
  $('choose').href=editor('client',{id:sample.id,alloy:model.metal});
  $('ringMetal').textContent=metal(model)+' · '+model.width+' mm';
  for(const b of alloys)b.setAttribute('aria-pressed',String(b.dataset.alloy===model.metal));
  orbit={};draw(true)
 }
 for(const b of alloys)b.onclick=()=>{model={...model,metal:b.dataset.alloy};chooseAlloy()};
 $('surprise').onclick=()=>select(1+Math.floor(Math.random()*(samples.length-1)));
 const previewWidth=()=>Math.max(800,Math.min(1280,Math.round(canvas.clientWidth*Math.max(2,window.devicePixelRatio||1))));
 const stopLayout=onLayout(canvas,()=>{
  if(!drag&&!settle&&canvas.width!==previewWidth())draw(true)
 });
 disconnect=()=>{stopLayout();cancelAnimationFrame(frame);clearTimeout(settle)};
 // Give taps and swipes immediate feedback. Render the full detail only
 // once the user has stopped rotating, changing colours or switching rings.
 function draw(interactive=false){
  clearTimeout(settle);settle=0;
  quickPending=interactive;
  if(frame)return;
  frame=requestAnimationFrame(()=>{
   frame=0;
   if(!canvas.isConnected)return;
   const {variant}=samples[index].model;
   const quick=!!drag||quickPending&&handheld.matches;
   const width=quick?motion.size:previewWidth();
   if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width*.63)}
   const start=performance.now();
   const light=daylight?{mode:'daylight',angle:-.28}:undefined;
   window.drawRing(canvas,model,variant,{...angle,light,quick,zoom:1,orbit});
   if(drag)motion.sample(performance.now()-start);
   else if(quick)settle=setTimeout(()=>draw(),140)
  });
 }
 function select(delta){
  index=(index+samples.length+delta)%samples.length;
  const item=samples[index];
  model=!delta&&previewMetal?{...item.model.c,metal:previewMetal}:item.model.c;
  ringIndex=index;
  count.textContent=position();
  syncSaved();
  const name=$('ringTitle');
  name.textContent=item.title;
  name.classList.toggle('longTitle',item.title.length>16);
  if(delta&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   canvas.animate?.([{opacity:.45,transform:'translateX('+(delta>0?12:-12)+'px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'})
  }
  angle={az:.32,elev:.457,roll:-.19};chooseAlloy();
 }
 function turn(dx,dy){
  angle.az-=dx*.012;
  angle.elev=Math.max(-1.56,Math.min(1.56,angle.elev+dy*.012));
  draw(true);
 }
 canvas.onpointerdown=e=>{
  if(e.button||drag)return;
  canvas.setPointerCapture(e.pointerId);drag=e;orbit={};
 };
 canvas.onpointermove=e=>{
  if(e.pointerId!==drag?.pointerId)return;
  turn(e.clientX-drag.clientX,e.clientY-drag.clientY);drag=e;
 };
 canvas.onlostpointercapture=()=>{drag=null;draw(true)};
 canvas.onkeydown=e=>{
  const step={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];
  if(step){e.preventDefault();turn(...step)}
 };
 // Drag the object to rotate. Swipe the caption to change designs.
 const title=$('ringTitle').parentElement;
 let start;
 title.onpointerdown=e=>{if(e.isPrimary){start=e;title.setPointerCapture(e.pointerId)}};
 title.onpointercancel=()=>{start=null};
 title.onpointerup=e=>{
  if(!start||e.pointerId!==start.pointerId)return;
  const dx=e.clientX-start.clientX,dy=e.clientY-start.clientY;
  if(Math.abs(dx)>Math.max(32,Math.abs(dy)*1.7))select(dx<0?1:-1);
  start=null
 };
 $('previous').onclick=()=>select(-1);
 $('next').onclick=()=>select(1);
 select(0);
}

function gallery(){
 root.replaceChildren($('gallery').content.cloneNode(true));
 const view=$('works'),ideas=$('ideas'),notice=$('notice'),stones=$('stones');
 const abort=new AbortController();
 const more=$('moreRings');
 const mode=$('openMode'),filterToggle=$('filterToggle');
 filterToggle.after(collectionTabs(false));
 const printMatch=document.createElement('a');
 printMatch.className='printMatch';printMatch.href='#prints';
 $('galleryFilters').after(printMatch);
 filterToggle.onclick=()=>filterToggle.setAttribute('aria-expanded',String(filterToggle.getAttribute('aria-expanded')!=='true'));
 if(new URLSearchParams(location.search).get('mode')!=='designer')mode.value='client';
 mode.onchange=()=>{
  const address=new URL(location.href);address.searchParams.set('mode',mode.value);
  history.replaceState(history.state,'',address);
  for(const a of root.querySelectorAll('.piece'))a.href=url({id:new URL(a.href).searchParams.get('id')})
 };
 let filter='all',records=[],next=null,shortlisted=false;
 const lookup=$('lookup'),savedOnly=$('savedOnly');
 function tally(){
  savedOnly.textContent='Shortlist · '+picks.size;
  savedOnly.setAttribute('aria-pressed',String(shortlisted))
 }
 function matches({id,title,model:{c,variant}}){
  if(shortlisted&&!picks.has(id))return false;
  const words=[title,metal(c),['flow','tide','melt','pebble'].includes(c.style)?'organic natural':'' ,c.bare?'':RingSettings.label(c,variant),c.style,c.finish,c.width,c.bare?'plain band':c.gems.map(g=>g.shape).join(' ')].join(' ').toLowerCase();
  return lookup.value.trim().toLowerCase().split(/\s+/).every(k=>words.includes(k))
 }
 savedOnly.onclick=()=>{shortlisted=!shortlisted;refresh()};
 lookup.oninput=refresh;
 // Render only visible rings, one per frame. Free offscreen buffers on long lists.
 const models=new WeakMap(),waiting=new Set(),recent=new Set(),visible=new Set();
 let frame;
 function paint(){
  frame=0;
  for(const t of waiting){
   waiting.delete(t);
   if(!t.isConnected)continue;
   const {c,variant}=models.get(t);
   const width=Math.min(600,Math.round(t.clientWidth*Math.max(2,window.devicePixelRatio||1)));
   if(!width||t.width===width)continue;
   t.width=width;t.height=Math.round(width*.68);
   window.drawRing(t,c,variant,{elev:.55,az:.42,roll:-.20,zoom:.91,quick:true});
   break;
  }
  if(waiting.size)frame=requestAnimationFrame(paint);
 }
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting&&target.isConnected){recent.delete(target);visible.add(target);waiting.add(target)}
   else{
    visible.delete(target);waiting.delete(target);
    if(target.width>1)recent.add(target);
    if(recent.size>16){
     const oldest=recent.values().next().value;
     recent.delete(oldest);oldest.width=1;oldest.height=1
    }
   }
  }
  if(!frame&&waiting.size)frame=requestAnimationFrame(paint);
 },{rootMargin:'180px'});
 const stopLayout=onLayout(root,()=>{
  for(const t of visible)waiting.add(t);
  if(!frame&&waiting.size)frame=requestAnimationFrame(paint);
 });
 disconnect=()=>{stopLayout();observer.disconnect();waiting.clear();visible.clear();cancelAnimationFrame(frame);abort.abort()};
 function section(target,items,title){
  target.replaceChildren();
  const shown=items.filter(matches).filter(({model:{c}})=>
   (filter==='all'||(filter==='silver')===(c.metal==='silver'))&&
   (stones.value==='all'||(stones.value==='bare')===c.bare));
  if(!shown.length)return 0;
  const heading=document.createElement('h2'),grid=document.createElement('div');
  heading.textContent=title;grid.className='rings';target.append(heading,grid);
  for(const item of shown){
   const a=document.createElement('a'),c=item.model.c;
   a.href=url(item);a.className='piece '+c.metal;
   a.innerHTML='<div><canvas width="1" height="1" aria-hidden="true"></canvas></div><strong></strong><small></small>';
   a.querySelector('strong').textContent=item.title;
   a.querySelector('small').textContent=metal(c)+' · '+c.width+' mm';
   const t=a.querySelector('canvas');models.set(t,item.model);const tile=document.createElement('div'),save=document.createElement('button');
   tile.className='showPiece';save.className='pickRing';save.setAttribute('aria-label','Shortlist '+item.title);
   save.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z"/></svg>';
   save.setAttribute('aria-pressed',String(picks.has(item.id)));
   save.onclick=()=>{
    if(!togglePick(item.id)){notice.textContent='Shortlist full. Remove a ring to add another.';return}
    save.setAttribute('aria-pressed',String(picks.has(item.id)));tally();
    if(shortlisted)refresh()
   };
   tile.append(a,save);grid.append(tile);observer.observe(t);
  }
  return shown.length;
 }
 function refresh(){
  filterToggle.classList.toggle('refined',filter!=='all'||stones.value!=='all');
  tally();observer.disconnect();waiting.clear();recent.clear();visible.clear();
  root.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
  const count=section(view,records,'From our studio')+section(ideas,[...samples.slice(40),...samples.slice(0,40)],'Inspiration');
  suggestPrints(printMatch,shortlisted?'':lookup.value);
  $('empty').hidden=count!==0||!printMatch.hidden;
 }
 for(const button of root.querySelectorAll('[data-filter]'))button.onclick=()=>{filter=button.dataset.filter;refresh()};
 stones.onchange=refresh;
 $('empty').querySelector('button').onclick=()=>{lookup.value='';shortlisted=false;filter='all';stones.value='all';refresh()};
 const seen=new Set();
 async function load(published){
  if(published)more.disabled=true;
  const request=new AbortController();
  const cancel=()=>request.abort(),timeout=setTimeout(cancel,12000);
  abort.signal.addEventListener('abort',cancel,{once:true});
  try{
   const path=published?'/studio/published'+(next?'?before='+next:''):'/studio/collection.json';
   const response=await fetch(path,{credentials:'omit',redirect:'error',signal:request.signal,cache:'no-store'});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(!view.isConnected||abort.signal.aborted)return;
   const additions=[];
   for(const item of data.items){
    const model=collectionModel(item?.model);
    if(!model||seen.has(item.id))continue;
    seen.add(item.id);
    additions.push({id:item.id,title:item.title,model});
   }
   if(published){
    records.push(...additions);
    next=data.next;more.hidden=!next;
   }else{
    records.unshift(...additions);
    notice.replaceChildren();
   }
   if(additions.length)refresh();
  }catch{
   if(!view.isConnected||published)return;
   notice.textContent='Could not load the workshop designs. ';
   const retry=document.createElement('button');retry.textContent='Try again';retry.onclick=()=>load(false);notice.append(retry);
  }finally{
   if(published)more.disabled=false;
   clearTimeout(timeout);abort.signal.removeEventListener('abort',cancel)
  }
 }
 more.hidden=true;more.onclick=()=>load(true);refresh();
 notice.textContent='Checking for studio designs…';
 load(false);
 if(navigator.onLine)load(true);
}
const studioTitle=document.title;
// The brand doubles as a return to the main site, even in installed mode.
function navigate(){
 disconnect();disconnect=()=>{};
 const page=location.hash.slice(1);
 const print=printRoute(page);
 const demo=page==='photo';
 const piece=demo?{type:'pendant',item:defaultPiece('pendant','halo')}:resolvePiece(page);
 const label=print?'Printed designs':piece?.type?pieces[piece.type].name:new Map([['gold','Gold mix'],['silver','Silver guide'],['collection','Design collection'],['sets','Matching sets']]).get(page);
 const wave=!page||page.startsWith('wave=')||page.startsWith('together=');
 root.classList.toggle('wavePage',wave);
 root.classList.toggle('homePage',!label&&!wave);
 root.classList.toggle('piecePage',!!piece?.type);
 root.classList.toggle('libraryPage',!!print||page==='collection'||page==='sets');
 root.classList.toggle('metalPage',page==='gold'||page==='silver');
 if(menu.open)menu.close();
 syncMast();
 document.title=(label?label+' · ':'')+studioTitle;
 document.querySelectorAll('.mast nav a').forEach(a=>{
  if(a.hash===(print?'#collection':piece?'':location.hash))a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 });
 if(wave){
  waveSession=mountWave(root,{editor,scope,liveWave,share:fragment=>share(null,fragment),openMenu:()=>$('moreStudio').click()});
  disconnect=()=>{waveSession.end();waveSession=null}
 }else if(page==='gold'||page==='silver')mountMetal(root,page,editor);
 else if(print){
  mountPrints(root,print,item=>editor('client',{print:item.id}),item=>'/bookexperience/?tier='+item.package+'&design='+item.id);
  if(!print.item)root.prepend(categoryBar(null))
 }
 else if(page==='collection'){gallery();root.prepend(categoryBar(null))}
 else if(page==='sets'){root.replaceChildren(categoryBar(null));disconnect=featureSets(root)}
 else if(piece?.type){
  const saved=recentPieces.get(piece.type);
  const initial=piece.item||(saved?.until>Date.now()?saved.item:firstPiece(piece.type));
  pieceSession=mountPiece(root,initial,share,favourites);
  // Exercise the same image importer as a local upload. No private
  // reference or geometry is taken from a URL or from a guest session.
  if(demo){
   requestAnimationFrame(()=>{
    if(location.hash!=='#photo')return;
    const card=document.createElement('canvas'),{cfg,v}=toRing(initial);
    card.width=660;card.height=760;
    window.drawRing(card,cfg,v,{az:0,elev:0,roll:0,zoom:.96,meshes:scene(initial),orthographic:true});
    window.PhotoOutline.open({image:card,type:'pendant',demo:true})
   })
  }
  disconnect=()=>{
   const item=pieceSession.current();
   if(item)recentPieces.set(piece.type,{item,until:Date.now()+45*60000});
   pieceSession.dispose();pieceSession=null
  }
 }else{
  home();
  if(piece?.invalid){
   const note=document.createElement('p');
   note.className='jwError';note.setAttribute('role','alert');
   note.textContent='This design link is incomplete or invalid. Choose a piece below to start again.';
   const dismiss=document.createElement('button');
   dismiss.textContent='Dismiss';dismiss.onclick=()=>note.remove();
   note.append(' ',dismiss);root.prepend(note)
  }
 }
 root.scrollTop=0;window.scrollTo(0,0);
 root.focus({preventScroll:true});
}
window.addEventListener('hashchange',navigate);
if(scope)window.addEventListener('pagehide',()=>{document.documentElement.style.visibility='hidden'});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
navigate();

if(!scope&&'serviceWorker' in navigator&&navigator.onLine){
 navigator.serviceWorker.register('/studio/sw.js',{scope:'/studio/'}).then(()=>navigator.serviceWorker.ready)
  .then(reg=>reg.active?.postMessage({type:'PUBLIC_RING_KIT'})).catch(()=>{})
}
