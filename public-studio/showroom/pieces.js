import '../designer/photo.js';
import '../designer/outline-mesh.js';
import '../designer/outline-band.js';
import '../designer/outline-segment.js';
import '../designer/outline-model.js';
import '../designer/outline-accents.js';
import '../designer/outline-editor.js';
import {drawTile} from './preview-tile.js';
import qrcode from '../designer/qr.js';
import {pieces,stones,cuts,defaultPiece,fields,advancedFields,accentInfo,centreCount,profiles,toRing} from './piece-model.js';
import {canPair,pair,single,checkDesign,hashFor,members,gemCount,metric,scene,profileScene} from './sets.js';
import {toolsFor,getNumber,unitFor,changeNumber,parseNumber,dragValue,pieceFile,openPieceFile} from './piece-tools.js';
export {resolvePiece} from './sets.js';

const metals={yellow:'Yellow gold',rose:'Rose gold',white:'White gold',silver:'Silver'};
const finishes={polished:'Polished',satin:'Satin',hammered:'Hammered'};
const pieceNames={bangle:'bracelet',earrings:'pair',nose:'nose stud',pendant:'pendant'};
const stoneName=p=>p.bare?'Plain band':(p.count>1?p.count+' × ':'')+stones[p.stone].name;
const settings={bezel:'Bezel',claw:'Claws'};
const gold=p=>p.metal==='silver'?'925 silver':p.karat+'K '+p.metal+' gold';
const grams=n=>'≈ '+n.toFixed(n<1?3:2)+' g';
const note=p=>p.mate?'Includes the pendant, both earrings and posts. No chain or backs.':({
 bangle:'Inner span excludes the wall. Check the fit over the hand.',
 earrings:p.style==='hoop'?p.diameter+' mm under the post. Both hoops and posts included.':'Both earrings and posts included. Detachable backs excluded.',
 nose:'One stud and post. Confirm the fit and material before making.',
 pendant:'Pendant and hanging loop included. Chain excluded.'
})[p.type];
const quantity=p=>p.mate?'Pendant & earrings':({bangle:'One bangle',earrings:'Matching pair',nose:'One stud',pendant:'One pendant'})[p.type];
const bodyLabel=p=>p.mate?'Pendant, earrings and posts':({bangle:'Bangle',earrings:'Both earrings with posts',nose:'Post',pendant:'Body and hanging loop'})[p.type];
const name=p=>pieces[p.type].styles[p.style];
const title=p=>['stud','drop','hoop'].includes(p.style)?name(p):name(p)+' '+(p.mate?'set':{bangle:'bangle',nose:'nose stud',earrings:'earrings',pendant:'pendant'}[p.type]);
const collection={
 earrings:['leaf','lotus','cascade','halo','fan','lantern','moon','wave','compass','heart','knot','stud','drop','hoop'],
 pendant:['lotus','cascade','halo','moon','leaf','sun','compass','wave','heart','knot','lantern','circle','bar','solo']
};
export const firstPiece=type=>defaultPiece(type,collection[type]?.[0]);
export const designUrl=p=>new URL('/studio/#'+hashFor(p),location.origin).href;
const defaults=p=>p.mate?[.10,.065,0]:p.type==='bangle'?[.2,.54,-.11]:p.type==='pendant'?[.18,.105,-.022]:
 p.type==='nose'?[.72,.35,-.14]:p.style==='hoop'?[.44,.09,.005]:p.style==='stud'?[.28,.09,0]:[.155,.08,.003];
const view=(p,key='angle')=>{
 if(key==='side'&&(p.mate||p.type==='earrings'))return {az:0,elev:0,roll:0,zoom:.96,profile:true};
 const [az,elev,roll]=key==='front'?[0,0,0]:key==='side'?[1.44,.04,0]:defaults(p);
 return {az,elev,roll,zoom:.96}
};
const lights={
 velvet:{mode:'softbox',angle:-.062,label:'Studio'},
 daylight:{mode:'sunlight',angle:-.28,label:'Sunlight'},
 sunset:{mode:'indoor',angle:.4,label:'Indoor'}
};
function paint(canvas,p,pose,quick=false,meshes){
 const {cfg,v}=toRing(p);
 return window.drawRing(canvas,cfg,v,{...pose,quick,meshes:meshes||(pose.profile?profileScene:scene)(p,quick)})
}
export function miniature(canvas,p){
 paint(canvas,p,{...view(p),zoom:.9},true)
}

const names={
 ring:'Rings',bangle:'Bracelets',earrings:'Earrings',nose:'Nose studs',pendant:'Pendants'
};
// Common category switcher in the showroom and on the design table.
const drawings={
 ring:'<ellipse cx="16" cy="19.5" rx="10.2" ry="9.2"/><path d="m10 9 3-4h6l3 4-6 6zM10 9h12m-8-4 2 10 2-10"/>',
 bangle:'<ellipse cx="16" cy="17" rx="14" ry="8" transform="rotate(-23 16 17)"/><path d="M3 23c4 3 12 1 17-2s9-7 9-10"/><path d="m16 19 3-3 3 3-3 3z"/>',
 earrings:'<path d="M9 11c-1 3-5 6-5 10a5 5 0 0 0 10 0c0-4-4-7-5-10ZM23 11c-1 3-5 6-5 10a5 5 0 0 0 10 0c0-4-4-7-5-10Z"/><circle cx="9" cy="8" r="2.4"/><circle cx="23" cy="8" r="2.4"/><path d="M7 20v2m14-2v2"/>',
 nose:'<path d="M14 16 5 25q-2 2 0 4l2 1m3-18 7-7 7 1 2 7-7 7zM11 12l9-2 4-4m-4 4-1 10m-2-15 3 5"/>',
 pendant:'<path d="M4 3q4 8 12 10Q24 11 28 3M16 16l-2-4a2.4 2.4 0 1 1 4 0z"/><circle cx="16" cy="22" r="6.8"/><path d="m12 22 4-4 4 4-4 4z"/>'
};
function icon(paths){
 return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`
}
export function categoryBar(active){
 const bar=document.createElement('div');
 bar.className='jwTypes';bar.setAttribute('role','navigation');bar.setAttribute('aria-label','Jewellery type');
 bar.innerHTML=Object.entries(names).map(([key,name])=>
  `<a href="${key==='ring'?'#':'#'+key}" ${key===active?'aria-current="page"':''}>${icon(drawings[key])}<span>${name}</span></a>`).join('');
 return bar
}

// Store one low-detail mesh while rotating. Release it on every model change.
// Pointer capture is per finger, so lifting a finger after pinching never jumps.
function stage(canvas,get,signal,notify,spin,adjust){
 const motion=window.ringMotion(660,384),points=new Map();
 let frame=0,settle,preview,mesh,source=get(),pose=view(source),light='velvet',zoom=1;
 let width,height,observer,last,gesture,active,custom=false,startTime=null,startAngle=0;
 const current=()=>({...pose,zoom:pose.zoom*zoom,light:lights[light]});
 function stop(){
  if(startTime===null)return;
  startTime=null;
  spin.setAttribute('aria-pressed','false');spin.setAttribute('aria-label','Rotate 360 degrees')
 }
 function normal(){
  stop();
  if(pose.profile){mesh=null;pose={...pose,profile:false,az:1.39}}
  if(!custom){notify('','custom');custom=true}
 }
 spin.addEventListener('click',()=>{
  if(startTime!==null){stop();render();return}
  normal();
  startTime=performance.now();startAngle=pose.az;
  spin.setAttribute('aria-pressed','true');spin.setAttribute('aria-label','Stop rotation');
  render(true)
 },{signal});

 // One pending frame reads the latest pose and design. Moving a slider or
 // pointer several times between paints must not cancel an already due frame.
 function render(quick=false){
  clearTimeout(settle);
  if(signal.aborted||document.hidden)return;
  preview=quick;
  if(!frame)frame=requestAnimationFrame(draw)
 }
 function refine(){
  if(startTime!==null)render(true);
  else if(!points.size)settle=setTimeout(()=>render(),120)
 }
 function draw(){
  frame=0;
  if(signal.aborted||document.hidden||!canvas.isConnected)return;
  width=canvas.clientWidth;height=canvas.clientHeight;
  if(!width||!height){stop();return}
  const p=get(),changed=source!==p;
  if(changed){mesh=null;source=p}
  let quick=preview;
  if(startTime!==null){
   const fraction=Math.min(1,(performance.now()-startTime)/9500);
   pose.az=startAngle+fraction*2*Math.PI;
   if(fraction===1){stop();pose.az=startAngle;quick=false}
   else quick=true
  }
  const dpi=Math.min(2.5,Math.max(2,window.devicePixelRatio||1));
  const key=[width,height,dpi,pose.az,pose.elev,pose.roll,pose.profile,zoom,light].join('/');
  if(last?.p===p&&last.key===key&&(last.degraded||!last.quick||quick)){
   if(last.quick&&!last.degraded)refine();
   return
  }
  const ratio=height/width;
  function paintFrame(fast){
   // A small phone should not rasterise a desktop-size buffer while moving.
   // The settled drawing always gets the full budget even after a slow drag.
   const moving=points.size||changed||startTime!==null;
   const budget=Math.max(motion.size,Math.min(width,540));
   const live=moving?Math.min(budget,Math.max(460,width*1.4)):budget;
   const target=fast?live:Math.min(1680,Math.max(720,width*dpi));
   const w=Math.max(1,Math.round(Math.min(target,Math.sqrt((fast?360000:1390000)/ratio))));
   const h=Math.max(1,Math.round(w*ratio));
   const start=performance.now();
   // During a dimension drag the next frame gets new vertices. Avoid copying
   // them until a camera gesture can actually reuse the source coordinates.
   if(fast&&!mesh&&!gesture&&(!changed||points.size||startTime!==null)){
    mesh=(pose.profile?profileScene:scene)(p,true);
    for(const m of mesh)m.source=m.p.map(v=>v.slice(0,6))
   }
   if(canvas.width!==w)canvas.width=w;
   if(canvas.height!==h)canvas.height=h;
   paint(canvas,p,current(),fast,fast?mesh:undefined);
   if(fast)motion.sample(performance.now()-start);
   last={p,key,quick:fast}
  }
  try{
   paintFrame(quick);
   if(quick)refine()
  }catch{
   stop();mesh=null;last=null;
   // A large raster may exceed a mobile canvas budget. Try a single small
   // frame, never escalate a failed preview to a larger allocation.
   if(!quick){
    try{paintFrame(true);last.degraded=true;notify('Showing a lower resolution preview.');return}catch{}
   }
   canvas.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height);
   notify('Preview unavailable. Reset this design or choose another.')
  }
 }
 function turn(dx,dy){
  if(!dx&&!dy)return;
  normal();pose.az+=dx;pose.elev=Math.max(-1.54,Math.min(1.54,pose.elev+dy));
  render(true)
 }
 function magnify(next){
  const value=Math.min(2.5,Math.max(.65,next));
  if(value===zoom)return;
  zoom=value;render(true)
 }
 const distance=()=>{
  const [a,b]=points.values();
  return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
 };
 function finish(e,cancel=false){
  const edit=gesture;
  gesture=null;active=undefined;
  if(cancel&&edit.cancel)edit.cancel(e);else edit.end(e)
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||points.size>=2||points.has(e.pointerId))return;
  stop();clearTimeout(settle);
  canvas.setPointerCapture(e.pointerId);
  // The second finger commits the current stroke before pinch takes over.
  if(gesture)finish(points.get(active));
  points.set(e.pointerId,e);
  if(points.size===1){
   gesture=adjust?.(e);
   if(gesture)active=e.pointerId
  }
 },{signal});
 canvas.addEventListener('pointermove',e=>{
  const old=points.get(e.pointerId);if(!old)return;
  const pinch=points.size===2?distance():0;
  points.set(e.pointerId,e);
  if(points.size===2){if(pinch>6)magnify(zoom*distance()/pinch)}
  else if(gesture&&active===e.pointerId)gesture.move(e);
  else turn((e.clientX-old.clientX)*.012,(e.clientY-old.clientY)*.012)
 },{signal});
 function release(e){
  if(!points.delete(e.pointerId))return;
  if(gesture&&active===e.pointerId)finish(e,e.type!=='pointerup');
  if(!points.size)render()
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release,{signal});
 canvas.addEventListener('dblclick',()=>magnify(1),{signal});
 canvas.addEventListener('keydown',e=>{
  const dir={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
  if(dir){e.preventDefault();turn(dir[0]*.17,dir[1]*.17)}
  if(['+','=','-','0'].includes(e.key)){
   e.preventDefault();magnify(e.key==='0'?1:zoom*(e.key==='-'?1/1.18:1.18))
  }
 },{signal});
 function suspend(){
  stop();
  if(gesture)finish(points.get(active),true);
  for(const id of points.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  points.clear();clearTimeout(settle);cancelAnimationFrame(frame);frame=0;
  mesh=null;last=null
 }
 const resize=()=>{if(width!==canvas.clientWidth||height!==canvas.clientHeight)render(true)};
 if(window.ResizeObserver){observer=new ResizeObserver(resize);observer.observe(canvas)}
 window.addEventListener('resize',resize,{signal});
 canvas.addEventListener('contextrestored',()=>{last=null;render()},{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else render()},{signal});
 signal.addEventListener('abort',()=>{observer?.disconnect();suspend()},{once:true});
 return {render,stop,reset(key='angle'){
   stop();custom=false;
   const next=view(get(),key);
   if(next.profile!==pose.profile)mesh=null;
   pose=next;zoom=1;notify('',key);render(true)
  },lighting(key){light=key;render(true)},zoom(factor){magnify(zoom*factor)},current}
}

const glyphs={
 edit:'<path d="m6 21 15-15 5 5-15 15-7 2 2-7zm12-12 5 5M16 27h11"/>',
 drag:'<path d="M3 16h26M10 9l-7 7 7 7M22 9l7 7-7 7"/>',
 folder:'<path d="M3 25V6h10l3 4h12v15zM3 14h25"/>',
 download:'<path d="M16 4v16m-6-6 6 6 6-6M5 21v6h22v-6"/>',
 play:'<path d="M9 5 26 16 9 27Z" fill="currentColor" stroke-width="1"/>',
 pause:'<path d="M11 6v20m10-20v20" stroke-width="5"/>',
 heart:'<path d="M16 27 5.2 16.5C-1.8 8.4 9.3.4 16 9c6.7-8.6 17.8-.6 10.8 7.5Z"/>',
 expand:'<path d="M12 5H5v7M20 5h7v7M5 20v7h7m8 0h7v-7"/>',
 shrink:'<path d="M5 12h7V5m15 7h-7V5M5 20h7v7m15-7h-7v7"/>',
 undo:'<path d="m11 6-7 7 7 7M5 13h14c10 0 10 13 0 13h-3"/>',
 redo:'<path d="m21 6 7 7-7 7m6-7H13C3 13 3 26 13 26h3"/>',
 reset:'<path d="M6 12a11 11 0 1 1 .5 10M5 5v8h8"/>',
 card:'<rect x="5" y="3" width="22" height="26" rx="3"/><path d="M10 22h12m-12 3h8M11 12l2-3h6l2 3-5 5z"/>',
 share:'<path d="M16 20V3m-6 6 6-6 6 6M6 15H4v12h24V15h-2"/>',
 set:'<path d="M7 4q5 7 9 9 5-2 9-9M16 13l-6 9 6 6 6-6z"/><path d="M4 12v3m24-3v3"/><circle cx="4" cy="18" r="2.6"/><circle cx="28" cy="18" r="2.6"/>',
 turn:'<path d="M10 11c-5 1-8 3-8 6s6 6 14 6 14-3 14-6-3-5-8-6M10 18l5 5-5 5"/><circle cx="16" cy="11" r="5"/>',
 check:'<path stroke-width="2.5" d="m7 16 6 6L26 9"/>',
 next:'<path d="m13 7 9 9-9 9"/>',prev:'<path d="m19 7-9 9 9 9"/>',
 plus:'<path d="M6 16h20M16 6v20"/>',minus:'<path d="M6 16h20"/>',
 down:'<path d="m8 12 8 8 8-8"/>',
 grid:'<rect x="4" y="4" width="10" height="10" rx="2"/><rect x="18" y="4" width="10" height="10" rx="2"/><rect x="4" y="18" width="10" height="10" rx="2"/><rect x="18" y="18" width="10" height="10" rx="2"/>',
 gem:'<path d="M3 12 9 5h14l6 7-13 15zM3 12h26m-18-7-2 7 7 15 7-15-2-7m-12 7 7-7 7 7"/>',
 metal:'<circle cx="12" cy="15" r="9.5"/><path d="M20 9a9.5 9.5 0 1 1-9 15"/>',
 ruler:'<path d="M3 20 21 2l9 9-18 18zM8 15l5 5m0-10 3 3m2-8 5 5"/>'
};
const symbol=key=>icon(glyphs[key]);
const tool=(id,label,key)=>`<button type="button" id="jw${id}" class="jwIcon" aria-label="${label}" title="${label}">${symbol(key)}</button>`;
function group(key,labels,render=(k,v)=>v){
 return Object.entries(labels).map(([k,v])=>`<button type="button" data-key="${key}" data-id="${k}" aria-pressed="false">${render(k,v)}</button>`).join('')
}

function stageHTML(){
 return `<section class="jwStudio" data-light="velvet" aria-label="3D jewellery preview">
  <div class="jwHeader"><div><div id="jwIndex"></div><h1 id="jwName"></h1><span id="jwInfo"></span></div>
   <div><button type="button" id="jwSpin" aria-pressed="false" aria-label="Rotate 360 degrees">${symbol('play')}${symbol('pause')}360°</button>${tool('Pin','Save to favourites','heart')}${tool('Expand','Full screen','expand')}<div class="jwZoom">${tool('Minus','Zoom out','minus')}${tool('Plus','Zoom in','plus')}</div></div></div>
  <div class="jwViewport"><canvas id="jwPiece" tabindex="0" aria-label="Drag or use arrow keys to turn. Pinch or use plus and minus to zoom."></canvas>
   <div class="jwTurn">${symbol('turn')}Drag to rotate</div>
  </div>
  <button type="button" id="jwDone">Done</button>
  <div class="jwDragBar" hidden>
   <span>${symbol('drag')}<span>Drag on the preview<strong id="jwReadout"></strong></span></span>
   <button type="button" id="jwRotate">${symbol('turn')}Rotate</button>
  </div>
  <div class="jwTools">
   <button class="jwLight" id="jwLight" aria-label="Switch lighting, Studio" title="Switch lighting"><i></i><span>Studio</span></button>
   <div class="jwViews">${group('view',{angle:'3D',front:'Front',side:'Side'})}</div>
   <button id="jwPair" aria-pressed="false">${symbol('set')}<span>Matching set</span></button>
  </div>
 </section>
 <section class="jwEditor" aria-label="Customise jewellery">
  <div class="jwTabs" role="group" aria-label="Design tools">${group('tab',{styles:'Designs',size:'Edit',gems:'Stones',metals:'Metal'},(k,v)=>symbol({styles:'grid',gems:'gem',metals:'metal',size:'edit'}[k])+v)}<button id="jwSave" type="button" aria-haspopup="dialog" aria-label="Save or open design">${symbol('card')}Save</button></div>
  <div id="jwSettings"></div>
  <button id="jwEditNow" type="button">${symbol('edit')}<span></span>${symbol('next')}</button>
 </section>
 <div class="jwUnder">
  <div class="jwHistory">${tool('Undo','Undo','undo')}${tool('Redo','Redo','redo')}${tool('Reset','Reset this design','reset')}</div>
  <button type="button" id="jwReference" aria-label="Photo to 3D" title="Import a photo or saved outline">${icon('<rect x="4" y="5" width="24" height="22" rx="4"/><path d="m4 22 7-7 5 5 5-6 7 7"/><circle cx="12" cy="11" r="2"/>')}<span>Photo to 3D</span></button>
  <button type="button" class="jwWeight" id="jwWeight" aria-haspopup="dialog"><span>Metal to prepare<b id="jwTotal"></b></span>${symbol('down')}</button>
 </div>
 <div class="jwActions">
  <button id="jwImage">${symbol('card')}Save or open</button>
  <button id="jwShare">${symbol('share')}Share design</button>
 </div>
 <p class="jwNotice" role="status" id="jwNotice"></p>
 <dialog class="jwCard" id="jwBreakdown" aria-labelledby="jwMeasureTitle"><div><h2 id="jwMeasureTitle">Metal estimate</h2><button aria-label="Close">×</button></div>
  <div id="jwWeights"></div>
 </dialog>
 <dialog id="jwFiles" class="jwCard" aria-labelledby="jwFilesTitle">
  <div><h2 id="jwFilesTitle">Your design</h2><button type="button" aria-label="Close">×</button></div>
  <a id="jwExport">${symbol('download')}Save editable design</a>
  <button type="button" id="jwImport">${symbol('folder')}Open saved design</button>
  <button type="button" id="jwCardImage">${symbol('card')}Design card with QR code</button>
  <button type="button" id="jwCopyLink">${symbol('share')}Share editable link</button>
  <p>Keep the JSON file to edit this design again. It contains only the jewellery details.</p>
  <input type="file" id="jwOpen" accept=".json,application/json" hidden>
 </dialog>
 <dialog class="jwTheatre" aria-label="Full screen preview"></dialog>`
}

const stoneText=p=>{
 const {width,length}=toRing(p).cfg.gems[0];
 return cuts[p.cut]+' · '+(width===length?length:length+' × '+width)+' mm'
};
const fitText=p=>p.style==='oval'?'Inner span '+p.diameter+' × '+Number((p.diameter*.84).toFixed(2))+' mm. '+note(p):note(p);
function swatches(key){
 return `<div class="jwSwatches">${group(key,stones,(id,s)=>`<i style="--stone:${s.color}"></i><span>${s.name}</span>`)}</div>`
}
const cutIcon={
 round:'<circle cx="16" cy="16" r="12"/><path d="m16 4 8 7v10l-8 7-8-7V11zm-8 7h16M8 21h16"/>',
 oval:'<ellipse cx="16" cy="16" rx="9.5" ry="13"/><path d="m16 3 6 9-1 9-5 8-5-8-1-9zM10 12h12m-11 9h10"/>',
 emerald:'<path d="M10 3h12l4 4v18l-4 4H10l-4-4V7zm0 4h12v18H10zM6 25h4M6 7h4m12 0h4m-4 18h4"/>',
 pear:'<path d="M16 3c-5 7-10 11-10 17a10 10 0 0 0 20 0c0-6-6-10-10-17zm0 0 6 17-6 9-6-9zm-6 17h12"/>'
};
function entry(p,field,target){
 const {key,label,min,max,step}=field,value=getNumber(p,field),unit=unitFor(field);
 const a11y=pieces[p.type].name+', '+label+(unit==='mm'?' in millimetres':unit==='%'?' in percent':unit==='°'?' in degrees':'');
 return `<div class="jwEntry">
  <button type="button" data-handle="${key}" aria-pressed="false" aria-label="Drag to adjust ${label.toLowerCase()}">${label}</button>
  <span class="jwUnit"><input id="dim-${target}-${key}" data-mm="${key}" data-for="${target}" type="text" inputmode="${min<0?'text':step===1?'numeric':'decimal'}" required autocomplete="off" aria-label="${a11y}" maxlength="7" value="${value}" min="${min}" max="${max}" step="${step}"><small>${unit}</small></span>
  <input type="range" aria-label="${pieces[p.type].name}, adjust ${label.toLowerCase()}" data-dim="${key}" data-for="${target}" min="${min}" max="${max}" step="${step}" value="${value}">
 </div>`
}
const stoneChoice=()=>`<div class="jwRows jwPlain">${group('bare',{false:'With stones',true:'Plain band'})}</div>`;
function controls(p,target,tools,part){
 const item=target?p.mate:p;
 const current=tools.find(t=>t.id===part);
 const list=current.fields;
 const body=part==='body',stone=part==='stone',mount=part==='mount';
 return `<div class="jwSizeGroup">
  ${p.mate?`<div class="jwRows jwMember">${group('member',{0:pieces[p.type].name,1:pieces[p.mate.type].name})}</div>`:''}
  <div class="jwRows jwParts">${group('part',Object.fromEntries(tools.map(t=>[t.id,t.title])))}</div>
  ${stone&&p.type==='bangle'?stoneChoice():''}
  ${mount?`<div class="jwRows jwMount">${group('setting',settings)}</div>`:''}
  ${list.map(f=>entry(item,f,target)).join('')}
  ${body&&p.type==='bangle'?`<div class="jwRows jwProfiles">${group('profile',profiles,(k,label)=>'<i></i>'+label)}</div>`:''}
  ${stone&&list.some(f=>f.key==='gemWidth')?`<button type="button" id="jwAuto" ${item.gemWidth===undefined?'hidden':''}>Use original stone proportions</button>`:''}
  <p class="jwFit" id="jwInclude"></p>
 </div>`
}
function form(p){
 const accent=accentInfo(p);
 const palette=accent.count?`<div class="jwRows jwStones">${group('stoneRow',{stone:'Centre',accent:'Accents · '+(accent.count+(p.mate?accentInfo(p.mate).count:0))})}</div>`:'';
 return `<div class="jwPage" data-page="styles">
  <div class="jwFilter"></div><div class="jwStyles"></div><div class="jwSavedNote"></div>
 </div>
 <div class="jwPage" data-page="gems" hidden>
  ${p.type==='bangle'?stoneChoice():''}
  <div id="jwStoneOptions" ${p.bare?'hidden':''}>
  ${palette}
  <div data-swatch="stone">${swatches('stone')}</div>
  ${accent.count?`<div data-swatch="accent" hidden>${swatches('accent')}</div>`:''}
  <h2>Centre cut</h2><div class="jwRows jwCuts">${group('cut',cuts,(id,name)=>icon(cutIcon[id])+name)}</div>
  <h2>Centre setting</h2><div class="jwRows">${group('setting',settings)}</div>
  </div>
  <p class="jwFit" id="jwFit"></p>
 </div>
 <div class="jwPage" data-page="metals" hidden>
  <h2>Metal</h2><div class="jwRows jwMetals">${group('metal',metals,(id,name)=>`<i data-alloy="${id}"></i>${name}`)}</div>
  <div id="jwPurity"><h2>Gold purity</h2><div class="jwRows">${group('karat',{9:'9K',14:'14K',18:'18K',22:'22K'})}</div></div>
  <h2>Finish</h2><div class="jwRows jwFinish">${group('finish',finishes,(id,name)=>`<i class="${id}"></i>${name}`)}</div>
 </div>
 <div class="jwPage" data-page="size" hidden></div>`
}


// The card uses the same geometry and estimates as the editor. Fit the full
// jewellery even if the client is zoomed right in on a detail when saving.
function saveImage(p,pose,signal){
 const output=document.createElement('canvas'),image=document.createElement('canvas');
 const w=metric(p),lines=[[quantity(p),gold(p)+' · '+finishes[p.finish]]];
 members(p).forEach((item,index)=>{
  const accent=accentInfo(item);
  if(p.mate)lines.push([pieces[item.type].name+' · finished',grams(w.parts[index].finished)]);
  if(!item.bare)lines.push([centreCount(item)+' × '+stones[item.stone].name,stoneText(item)+' · '+settings[item.setting]]);
  if(item.type==='bangle')lines.push(['Band profile',profiles[item.profile]+(item.bare?' · Plain band':'')]);
  if(accent.count)lines.push([accent.count+' × '+stones[accent.stone].name,'Round · '+accent.size+' mm']);
  const dims=fields(item).filter(f=>f.key!=='size').map(f=>f.label+' '+item[f.key]+' mm');
  for(const field of advancedFields(item))if(!['gemWidth','count'].includes(field.key))
   dims.push(field.label+' '+getNumber(item,field)+unitFor(field));
  for(let i=0;i<dims.length;i+=2)lines.push([dims[i],dims[i+1]||''])
 });
 lines.push([bodyLabel(p),grams(w.band)],['All stone settings',grams(w.setting)],['Finished metal estimate',grams(w.finished)],['Metal to prepare (+10%)',grams(w.total)]);
 output.width=1200;output.height=2*(602+lines.length*34);
 const ctx=output.getContext('2d');
 ctx.scale(2,2);
 ctx.fillStyle='#faf7f1';ctx.fillRect(0,0,600,output.height/2);
 function text(s,x,y,font,color='#38271e',align='left',max=516){
  ctx.textAlign=align;ctx.fillStyle=color;ctx.font=font;ctx.fillText(s,x,y,max)
 }
 text((document.documentElement.dataset.studioName||document.querySelector('.brand span')?.firstChild?.textContent||'Ring Studio').toUpperCase(),42,43,'bold 13px Arial','#865533');
 text(title(p),42,92,'38px Georgia');
 image.width=1040;image.height=612;paint(image,p,{...pose,zoom:.98});
 ctx.drawImage(image,40,100,520,306);
 let y=423;
 for(const [a,b] of lines){
  ctx.fillStyle='#ded7cb';ctx.fillRect(42,y,516,1);
  const font=(a===lines.at(-1)[0]?'bold ':'')+'16px Arial';
  text(a,42,y+23,font,'#38271e','left',215);text(b,558,y+23,font,'#38271e','right',290);
  y+=34
 }
 ctx.fillStyle='#ded7cb';ctx.fillRect(42,y,516,1);
 text('Scan to edit in Ring Studio',42,y+46,'23px Georgia');
 text(note(p),42,y+74,'14px Arial','#65513e','left',372);
 text('Metal only. Overlap at joints can reduce weight.',42,y+98,'14px Arial','#65513e','left',372);
 if(p.metal==='white')text('White gold uses an approximate alloy density.',42,y+120,'14px Arial','#65513e','left',372);
 const code=qrcode(0,'M');code.addData(designUrl(p));code.make();
 const n=code.getModuleCount(),scale=Math.floor(252/(n+8)),left=1116-(n+8)*scale;
 ctx.setTransform(1,0,0,1,0,0);
 ctx.fillStyle='white';ctx.fillRect(left,2*y+34,(n+8)*scale,(n+8)*scale);
 ctx.fillStyle='#231811';
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(code.isDark(r,c))ctx.fillRect(left+(c+4)*scale,2*y+34+(r+4)*scale,scale,scale);
 // Give mobile clients a real image to save even inside an in-app browser.
 const dialog=document.createElement('dialog');
 dialog.className='jwCard';dialog.setAttribute('aria-label','Save design card');
 dialog.innerHTML=`<div><h2>Design card</h2><button aria-label="Close">×</button></div>
 <img alt="${title(p)} with measurements, estimated metal weight and an editable QR code">
 <p>Scan the QR code to edit. On a phone, press and hold the image to save it.</p>
 <a download="Ring-Studio-${p.type}-${p.style}.png">Download PNG</a>`;
 const link=dialog.querySelector('a');
 const data=output.toDataURL('image/png');
 dialog.querySelector('img').src=link.href=data;
 let download;
 output.toBlob(blob=>{
  if(blob&&dialog.isConnected){
   download=URL.createObjectURL(blob);link.href=download
  }
 },'image/png');
 dialog.querySelector('button').onclick=()=>dialog.close();
 const close=()=>dialog.close();
 signal.addEventListener('abort',close,{once:true});
 dialog.onclose=()=>{
  signal.removeEventListener('abort',close);dialog.remove();
  if(download)URL.revokeObjectURL(download)
 };
 document.body.append(dialog);dialog.showModal()
}

const families={
 earrings:{all:'All',studs:'Studs',drops:'Drops',hoops:'Hoops'},
 pendant:{all:'All',botanical:'Nature',form:'Sculptural',classic:'Classic'}
};
function filterStyle(type,style){
 if(type==='earrings')return style==='hoop'?'hoops':['stud','lotus','halo','compass','heart'].includes(style)?'studs':'drops';
 return ['lotus','leaf','moon','sun'].includes(style)?'botanical':['knot','wave','lantern','heart','compass'].includes(style)?'form':'classic'
}
const normalize=n=>String(n).padStart(2,'0');
export function mountPiece(root,initial,share,book=new Map(),box=null){
 let p=initial,valid=true,history=[],forward=[],lastInput='',error='',tab='styles',row='stone',filter='all',light='velvet';
 let thumbFrame,statusTimer;
 const controller=new AbortController(),{signal}=controller;
 const layout=document.createElement('div');
 layout.className='jwLayout';layout.innerHTML=stageHTML();
 root.replaceChildren(categoryBar(p.type),layout);
 const $=id=>root.querySelector('#jw'+id),all=s=>layout.querySelectorAll(s);
 const settingsBox=$('Settings'),studio=layout.querySelector('.jwStudio'),theatre=layout.querySelector('.jwTheatre');
 const order=collection[p.type]||Object.keys(pieces[p.type].styles);
 const variations=new Map(),paired=new Map(),cache=new Map(),thumbs=new Set();
 const messageBox=document.createElement('p');
 messageBox.className='jwError';messageBox.setAttribute('role','alert');
 const picked=()=>Array.from(book.values()).filter(q=>q.type===p.type);
 function saveEdits(){
  variations.set(p.style,single(p));
  if(p.mate)paired.set(p.style,p.mate)
 }
 function matching(item){
  return canPair(item)?pair(item,paired.get(item.style)):item
 }
 function getStyle(id){
  const item=variations.get(id)||defaultPiece(p.type,id);
  return p.mate?matching(item):item
 }
 function status(message,key){
  if(key)for(const b of all('[data-key="view"]'))b.setAttribute('aria-pressed',String(b.dataset.id===key));
  clearTimeout(statusTimer);
  $('Notice').textContent=message||error;
  if(message)statusTimer=setTimeout(()=>{$('Notice').textContent=error},3300)
 }
 // Only the active member's dimensions are in the DOM. The pair shares a
 // colourway, but editing e.g. a pendant width never resizes the earrings.
 let target=0,part='body',handle='',dragging=true,weightTimer,download;
 const item=()=>target?p.mate:p;
 const sizePage=()=>settingsBox.querySelector('[data-page=size]');
 const displayed=()=>toolsFor(item()).find(t=>t.id===part)?.fields||[];
 const dragBar=studio.querySelector('.jwDragBar'),toolsBar=studio.querySelector('.jwTools');
 const canvas=$('Piece'),rotateLabel=canvas.getAttribute('aria-label');
 function syncDrag(){
  const field=tab==='size'&&dragging&&displayed().find(f=>f.key===handle);
  const active=!!field;
  dragBar.hidden=!active;toolsBar.hidden=active;
  studio.classList.toggle('adjusting',active);
  canvas.setAttribute('aria-label',active?'Drag left or right to adjust '+field.label.toLowerCase()+'. Pinch to zoom.':rotateLabel);
  for(const el of all('[data-handle]'))el.setAttribute('aria-pressed',String(active&&el.dataset.handle===handle));
  if(active)$('Readout').textContent=field.label+' · '+getNumber(item(),field)+(unitFor(field)==='mm'?' mm':unitFor(field))
 }
 function sizeControls(){
  if(!p.mate)target=0;
  const tools=toolsFor(item());
  const current=tools.find(t=>t.id===part)||tools[0];
  part=current.id;
  if(!current.fields.some(f=>f.key===handle)){
   handle=(current.fields.find(f=>f.key==='width')||current.fields[0])?.key||''
  }
  sizePage().innerHTML=controls(p,target,tools,part);
  $('Include').textContent=fitText(item());
  syncDrag()
 }
 function arm(key){
  if(key===handle&&dragging)return;
  handle=key;dragging=true;viewer.stop();syncDrag()
 }
 function syncNumbers(except){
  const current=item();
  for(const f of displayed()){
   const el=sizePage().querySelector('[data-mm="'+f.key+'"]');
   if(!el)continue;
   const range=el.closest('.jwEntry').querySelector('input[type=range]');
   const val=getNumber(current,f);
   for(const input of [el,range]){
    if(input.min!==String(f.min))input.min=f.min;
    if(input.max!==String(f.max))input.max=f.max;
    if(input!==except&&input.value!==String(val))input.value=val
   }
  }
  if($('Auto'))$('Auto').hidden=current.gemWidth===undefined;
  syncDrag()
 }
 function adjust(e){
  if(document.body.dataset.keyboard)return;
  if(tab!=='size'||!dragging||!valid||!handle)return;
  const field=displayed().find(f=>f.key===handle);
  if(!field)return;
  lastInput='';
  const start=p,initialValue=getNumber(item(),field),span=canvas.clientWidth;
  let last=initialValue;
  function move(event){
   const n=dragValue(field,initialValue,event.clientX-e.clientX,span);
   if(last===n)return;
   const next=n===initialValue?start:changeNumber(start,target,field.key,n);
   const message=checkDesign(next);
   if(message){status(message);return}
   last=n;
   commit(next,{source:'drag'});
   syncNumbers()
  }
  return {move,end(event){move(event);lastInput=''},cancel(){lastInput=''}}
 }
 const viewer=stage(canvas,()=>p,signal,status,$('Spin'),adjust);
 try{
  const mode=sessionStorage.getItem('tre.public.lighting.v1');
  light=Object.keys(lights).find(key=>lights[key].mode===mode)||light
 }catch{}
 function updateLight(){
  const button=$('Light');
  studio.dataset.light=light;button.querySelector('span').textContent=lights[light].label;
  button.setAttribute('aria-label','Switch lighting, '+lights[light].label);viewer.lighting(light)
 }
 updateLight();
 // Keep the keyboard action in place until its click has been dispatched.
 $('Done').addEventListener('pointerdown',e=>e.preventDefault(),{signal});

 const focused=()=>theatre.open;
 function exit(){
  if(studio.parentNode!==theatre||signal.aborted)return;
  layout.prepend(studio);$('Expand').innerHTML=symbol('expand');
  $('Expand').setAttribute('aria-label','Full screen');$('Expand').title='Full screen';
  $('Expand').focus({preventScroll:true});viewer.render(true)
 }
 theatre.onclose=exit;
 function enter(){
  if(focused()){theatre.close();return}
  theatre.append(studio);theatre.showModal();
  $('Expand').innerHTML=symbol('shrink');$('Expand').setAttribute('aria-label','Exit full screen');
  $('Expand').title='Exit full screen';$('Expand').focus();viewer.render(true)
 }
 $('Breakdown').querySelector('button').onclick=()=>$('Breakdown').close();

 // Generate a tile only when it approaches the scroll window. The bounded
 // cache stores small pixels rather than meshes or client data.
 function showTile(canvas,tile){
  canvas.width=tile.width;canvas.height=tile.height;
  canvas.getContext('2d').drawImage(tile,0,0);
  canvas.dataset.ready='1'
 }
 function preview(){
  thumbFrame=0;
  for(const canvas of thumbs){
   thumbs.delete(canvas);
   if(!canvas.isConnected||!canvas.clientWidth)continue;
   const item=canvas.design,key=hashFor(item);
   try{
    let tile=cache.get(key);
    if(!tile){
     tile=document.createElement('canvas');tile.width=304;tile.height=234;
     miniature(tile,item);
     if(cache.size>=24)cache.delete(cache.keys().next().value);
     cache.set(key,tile)
    }
    showTile(canvas,tile)
   }catch{canvas.hidden=true}
   break
  }
  if(thumbs.size)thumbFrame=requestAnimationFrame(preview)
 }
 function queue(canvas){
  thumbs.add(canvas);
  if(!thumbFrame)thumbFrame=requestAnimationFrame(preview)
 }
 const observer=window.IntersectionObserver&&new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting&&!target.dataset.ready)queue(target);else thumbs.delete(target)
  }
 },{rootMargin:'120px'});
 function paintStyles(scroll=false){
  const grid=settingsBox.querySelector('.jwStyles'),pane=grid.parentElement;
  const categories=families[p.type]||{all:'All designs'};
  const favourites=picked();
  settingsBox.querySelector('.jwFilter').innerHTML=group('filter',{...categories,saved:symbol('heart')+' '+favourites.length});
  for(const b of all('[data-key="filter"]')){
   b.setAttribute('aria-pressed',String(b.dataset.id===filter));
   if(b.dataset.id==='saved')b.setAttribute('aria-label','Favourites, '+favourites.length)
  }
  observer?.disconnect();thumbs.clear();grid.replaceChildren();
  const saved=filter==='saved';
  grid.classList.toggle('jwCompare',saved);
  const list=saved?favourites:order.filter(id=>filter==='all'||filterStyle(p.type,id)===filter).map(getStyle);
  let active;
  const key=hashFor(p);
  for(const item of list){
   const button=document.createElement('button');
   const itemKey=hashFor(item),selected=itemKey===key;
   button.type='button';button.dataset.key='style';button.design=item;
   button.setAttribute('aria-pressed',String(selected));
   button.innerHTML=`<canvas width="1" height="1" aria-hidden="true"></canvas><span>${name(item)}</span>${item.mate?'<small>Set</small>':''}<i>${symbol('check')}</i>`;
   button.title=title(item)+' · '+gold(item)+' · '+stoneName(item);
   if(saved){
    button.setAttribute('aria-label',button.title);
    const spec=document.createElement('div');
    spec.innerHTML=`${gold(item)} · ${finishes[item.finish]}<br>${stoneName(item)}${item.bare?'':' · '+item.size+' mm'}<br>${grams(metric(item).total)} to prepare`;
    button.append(spec)
   }
   const canvas=button.querySelector('canvas');canvas.design=item;grid.append(button);
   const tile=cache.get(itemKey);
   if(tile)showTile(canvas,tile);
   else drawTile(canvas,itemKey,()=>{
    if(observer)observer.observe(canvas);else queue(canvas)
   });
   if(selected)active=button
  }
  settingsBox.querySelector('.jwSavedNote').textContent=saved?
   (list.length?(box?.kept()?'Saved in this browser.':'Open Saved on the Studio home screen to keep your designs.'):'Tap the heart above your design to save a version here.'):'';
  // On a phone the thumbnails form a single swipeable strip. Rebuilding the
  // controls after a selection must not send the strip back to its start.
  if(grid.scrollWidth>grid.clientWidth){
   if(active)grid.scrollLeft=active.offsetLeft-(grid.clientWidth-active.offsetWidth)/2;
   else if(scroll)grid.scrollLeft=0
  }
  if(scroll){
   pane.scrollTop=0;
   if(active&&active.offsetTop+active.offsetHeight>pane.clientHeight)pane.scrollTop=active.offsetTop-56
  }
 }
 function showSelectedGem(){
  const swatch=settingsBox.querySelector('[data-swatch]:not([hidden]) [aria-pressed="true"]');
  if(!swatch)return;
  const strip=swatch.parentElement;
  if(strip.scrollWidth<=strip.clientWidth)return;
  if(swatch.offsetLeft<strip.scrollLeft||swatch.offsetLeft+swatch.offsetWidth>strip.scrollLeft+strip.clientWidth){
   strip.scrollLeft=swatch.offsetLeft-(strip.clientWidth-swatch.offsetWidth)/2
  }
 }
 function showTab(key,scroll=true){
  tab=key;layout.dataset.panel=key;
  $('EditNow').hidden=key!=='styles';
  if(tab==='size')dragging=true;
  syncDrag();
  for(const b of all('[data-key="tab"]'))b.setAttribute('aria-pressed',String(b.dataset.id===key));
  for(const page of all('[data-page]'))page.hidden=page.dataset.page!==key;
  if(key==='styles')paintStyles(scroll);
  if(key==='gems')showSelectedGem();
  const page=settingsBox.querySelector('[data-page="'+key+'"]');
  if(scroll&&key!=='styles')page.scrollTop=0;
  if(!observer)for(const c of all('.jwStyles canvas:not([data-ready])'))queue(c)
 }
 function build(scroll=false){
  const old=settingsBox.querySelector('[data-page="'+tab+'"]')?.scrollTop||0;
  observer?.disconnect();thumbs.clear();
  settingsBox.innerHTML=form(p);
  sizeControls();
  if(!accentInfo(p).count)row='stone';
  showTab(tab,scroll);
  if(!scroll)settingsBox.querySelector('[data-page="'+tab+'"]').scrollTop=old
 }
 function updateWeight(){
  clearTimeout(weightTimer);weightTimer=null;
  if(!valid||signal.aborted)return;
  try{
   const w=metric(p);
   $('Total').textContent=grams(w.total);
   const lines=[[gold(p),quantity(p)],[bodyLabel(p),grams(w.band)],['Settings · '+gemCount(p)+' stone'+(gemCount(p)===1?'':'s'),grams(w.setting)]];
   if(p.mate)members(p).forEach((item,i)=>lines.push([name(item)+' '+(item.type==='earrings'?'pair':'pendant')+' · finished',grams(w.parts[i].finished)]));
   lines.push(['Finished metal',grams(w.finished)],['Extra metal (10%)',grams(w.total-w.finished)],['Metal to prepare',grams(w.total)]);
   $('Weights').innerHTML=lines.map(([k,v])=>`<div><span>${k}</span><span>${v}</span></div>`).join('')+
    `<p>Estimated metal only. Overlap at joints can reduce weight. ${note(p)}${p.metal==='white'?' White gold uses an approximate density.':''}</p>`
  }catch{
   $('Total').textContent='Unavailable';$('Weights').textContent='Could not estimate the metal for these measurements.'
  }
 }
 function check(message,input){
  error=message;valid=!message;
  for(const key of ['Share','Save','Image','Pin','Pair','Weight'])$(key).disabled=!valid;
  $('Undo').disabled=valid&&!history.length;$('Redo').disabled=!valid||!forward.length;
  for(const el of all('[aria-invalid]'))el.removeAttribute('aria-invalid');
  messageBox.remove();
  if(message){
   messageBox.textContent=message;
   input.setAttribute('aria-invalid','true');input.closest('.jwEntry').after(messageBox);
   $('Total').textContent='Check size'
  }
  status('')
 }
 function refresh(redraw=true,continuous=false){
  saveEdits();check('');
  const key=hashFor(p);
  if(!continuous)for(const b of all('[data-key]')){
   const k=b.dataset.key;
   if(['view','filter','tab'].includes(k))continue;
   const pressed=k==='style'?hashFor(b.design)===key:String(k==='stoneRow'?row:k==='part'?part:k==='member'?target:p[k])===b.dataset.id;
   b.setAttribute('aria-pressed',String(pressed))
  }
  for(const box of all('[data-swatch]'))box.hidden=box.dataset.swatch!==row;
  if(tab==='gems')showSelectedGem();
  $('Purity').hidden=p.metal==='silver';
  $('Name').textContent=name(p);
  $('Index').textContent=(p.mate?'Matching set':names[p.type])+'   /   '+normalize(order.indexOf(p.style)+1)+' of '+normalize(order.length);
  $('Info').textContent=gold(p)+' · '+stoneName(p);
  $('EditNow').querySelector('span').textContent=p.mate?'Edit this set':p.type==='earrings'?'Edit these earrings':'Edit this '+pieceNames[p.type];
  $('Pair').hidden=!canPair(p);
  $('Pair').setAttribute('aria-pressed',String(!!p.mate));
  $('Pair').querySelector('span').textContent=p.mate?(p.type==='earrings'?'Pair only':'Pendant only'):'Matching set';
  $('Pin').setAttribute('aria-pressed',String(book.has(key)));
  $('Pin').title=book.has(key)?'Remove from favourites':'Save to favourites';
  $('Pin').setAttribute('aria-label',$('Pin').title);
  $('Fit').textContent=members(p).map(item=>{
   if(item.bare)return 'No stones or settings. Choose With stones to add them.';
   const a=accentInfo(item);
   return (p.mate?(item.type==='pendant'?'Pendant':'Pair')+' · ':'')+centreCount(item)+' × '+stoneText(item)+(a.count?' + '+a.count+' × '+a.size+' mm '+stones[item.accent].name:'')
  }).join('  /  ');
  $('Include').textContent=fitText(item());
  layout.style.setProperty('--rim',({yellow:'#b97f34',silver:'#92999e',white:'#a8a19c',rose:'#b26855'})[p.metal]);
  layout.style.setProperty('--soft',({yellow:'#ffe1a0',silver:'#ebeff1',white:'#f1ede8',rose:'#f9c5b4'})[p.metal]);
  // Measuring a fresh setting can cost more than a preview frame. During
  // drags measure the latest model at most every 110 ms, and flush on open.
  if(continuous)weightTimer??=setTimeout(updateWeight,110);
  else updateWeight();
  if(redraw)viewer.render(true)
 }
 function commit(next,{source='',rebuild=false,reset=false,scroll=false}={}){
  const message=checkDesign(next);
  if(message){status(message);return}
  if(hashFor(next)!==hashFor(p)){
   if(!source||source!==lastInput)history=[...history.slice(-31),p];
   p=next;forward=[]
  }
  lastInput=source;saveEdits();
  if(rebuild)build(scroll);
  refresh(!reset,!!source);
  if(reset)viewer.reset()
 }
 function restore(redo){
  const from=redo?forward:history,to=redo?history:forward;
  if(valid&&from.length){to.push(p);p=from.pop()}
  lastInput='';saveEdits();filter='all';build(true);refresh(false);viewer.reset()
 }
 function measure(input,slider){
  const key=input.dataset.mm;
  const field=displayed().find(f=>f.key===key);
  if(!field)return;
  const previous=settingsBox.querySelector('[aria-invalid]');
  if(previous&&previous!==input){
   const old=displayed().find(f=>f.key===previous.dataset.mm);
   previous.value=getNumber(item(),old)
  }
  const parsed=parseNumber(input.value,field);
  if(parsed.error){check(parsed.error,input);return}
  const next=changeNumber(p,target,key,parsed.n);
  const message=checkDesign(next);
  if(message){check(message,input);return}
  arm(key);
  commit(next,{source:key+target});
  syncNumbers(slider?null:input)
 }
 settingsBox.addEventListener('input',e=>{
  const input=e.target;
  if(input.matches('[data-mm]'))measure(input);
  else if(input.matches('[data-dim]')){
   const edit=input.closest('.jwEntry').querySelector('[data-mm]');
   edit.value=input.value;measure(edit,true)
  }
 },{signal});
 settingsBox.addEventListener('focusout',e=>{
  lastInput='';
  if(valid&&e.target.matches('[data-mm]'))syncNumbers()
 },{signal});
 settingsBox.addEventListener('keydown',e=>{
  if(!e.target.matches('[data-mm]'))return;
  if(e.key==='Enter'&&valid)e.target.blur();
  if(e.key==='Escape'){check('');syncNumbers();updateWeight();e.target.blur()}
 },{signal});
 settingsBox.addEventListener('change',e=>{if(e.target.matches('[type="range"]'))lastInput=''},{signal});
 const files=$('Files');
 function releaseFile(){
  if(download)URL.revokeObjectURL(download);
  download=null
 }
 files.addEventListener('close',releaseFile,{signal});
 files.querySelector('button').onclick=()=>files.close();
 $('Open').onchange=async()=>{
  const file=$('Open').files[0];
  if(!file)return;
  $('Open').value='';
  let design=null;
  try{if(file.size<=2048)design=openPieceFile(await file.text())}catch{}
  if(signal.aborted)return;
  files.close();
  if(!design){status('Choose a Ring Studio jewellery JSON file.');return}
  if(design.type!==p.type){location.hash=hashFor(design);return}
  filter='all';part='body';target=0;handle='';dragging=true;tab='size';
  commit(design,{rebuild:true,reset:true,scroll:true});
  status('Design opened.')
 };
 layout.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const {key,id}=b.dataset;
  if(b===$('Done')){if(valid)document.activeElement?.blur();else settingsBox.querySelector('[aria-invalid]')?.focus();return}
  if(b===$('Rotate')){dragging=false;syncDrag();return}
  if(b===$('Spin')&&dragging&&tab==='size'){dragging=false;syncDrag()}
  if(key==='view')return viewer.reset(id);
  if(b===$('Plus')||b===$('Minus'))return viewer.zoom(b===$('Plus')?1.2:1/1.2);
  if(b===$('Light')){
   const list=Object.keys(lights);light=list[(list.indexOf(light)+1)%list.length];
   try{sessionStorage.setItem('tre.public.lighting.v1',lights[light].mode)}catch{}
   updateLight();return
  }
  if(b===$('Reference')){viewer.stop();window.PhotoOutline.pick(p.type);return}
  if(b===$('Expand'))return enter();
  if(b===$('Undo')||b===$('Redo'))return restore(b===$('Redo'));
  if(b===$('Reset')){
   const base=defaultPiece(p.type,p.style);
   return commit(p.mate?pair(base):base,{rebuild:true,reset:true})
  }
  if(!valid){settingsBox.querySelector('[aria-invalid]')?.focus();return}
  if(b===$('EditNow')||key==='tab'){
   const next=b===$('EditNow')?'size':id;
   if(next==='size')viewer.stop();
   showTab(next,next!=='styles');return
  }
  if(b.dataset.handle){arm(b.dataset.handle);return}
  if(key==='part'||key==='member'){
   if(key==='member')target=Number(id);else part=id;
   handle='';dragging=true;viewer.stop();sizeControls();sizePage().scrollTop=0;refresh(false);return
  }
  if(b===$('Auto')){
   const current={...item()};delete current.gemWidth;
   return commit(target?{...p,mate:current}:current,{rebuild:true})
  }
  if(key==='bare'){
   if(p.bare===(id==='true'))return;
   return commit({...p,bare:id==='true'},{rebuild:true})
  }
  if(key==='filter'){filter=id;paintStyles(true);return}
  if(key==='style'){
   if(hashFor(p)===hashFor(b.design))return;
   part='body';target=0;handle='';
   return commit(b.design,{rebuild:true,reset:true})
  }
  if(key==='stoneRow'){row=id;refresh(false);return}
  if(b===$('Pair')){
   return commit(p.mate?single(p):matching(p),{rebuild:true,reset:true})
  }
  if(b===$('Pin')){
   const token=hashFor(p);
   if(box){if(!box.togglePiece(p))return}
   else if(book.has(token))book.delete(token);
   else{
    if(book.size>=32){status('Favourites full. Remove one to save this version.');return}
    book.set(token,p)
   }
   if(tab==='styles')paintStyles();
   refresh(false);
   status(book.has(token)?(box?.kept()?'Saved on this device.':'Saved to favourites for this visit.'):'Removed from favourites.');return
  }
  if(b===$('Weight')||b===$('Share')||b===$('Image')||b===$('Save')){viewer.stop();viewer.render()}
  if(b===$('Weight')){updateWeight();$('Breakdown').showModal();return}
  if(key){
   const next={...p,[key]:key==='karat'?Number(id):id};
   if(key==='cut'&&p.cut!==id)delete next.gemWidth;
   return commit(p.mate?pair(next,p.mate):next,{rebuild:key==='cut'})
  }
  if(b===$('Share')||b===$('CopyLink')){files.close();share(p);return}
  if(b===$('Image')||b===$('Save')){
   releaseFile();
   download=URL.createObjectURL(new Blob([pieceFile(p)],{type:'application/json'}));
   $('Export').href=download;$('Export').download='Ring-Studio-'+p.type+'-'+p.style+'.json';
   files.showModal();return
  }
  if(b===$('Import')){$('Open').click();return}
  if(b===$('CardImage')){
   files.close();
   try{saveImage(p,viewer.current(),signal)}
   catch{status('Could not save the image. Use Share design to keep the link.')}
  }
 },{signal});
 signal.addEventListener('abort',()=>{
  clearTimeout(weightTimer);releaseFile();if(files.open)files.close();
  clearTimeout(statusTimer);cancelAnimationFrame(thumbFrame);observer?.disconnect();thumbs.clear();cache.clear();
  if(focused())theatre.close();
  if($('Breakdown')?.open)$('Breakdown').close()
 });
 saveEdits();build(true);refresh(false);viewer.reset();
 return {dispose:()=>controller.abort(),current:()=>valid?p:null,share(){
  if(valid)$('Share').click();
  else settingsBox.querySelector('[aria-invalid]')?.focus()
 }}
}
