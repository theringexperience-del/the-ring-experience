// The same section curves drive the preview, editor, weight and booking.
import {encodePass} from '../designer/pass.js';

const metals={silver:'Sterling silver',yellow:'18K yellow gold',rose:'18K rose gold',red:'18K red gold',white:'18K white gold'};
const gems=[['No stone','transparent'],['Blue sapphire','#1648a1'],['Ruby','#b6173c'],['Emerald','#118965'],['Yellow sapphire','#dfa321'],['Moonstone','#b7d7ef'],['Diamond','#e8eef4'],['Aquamarine','#51bad5'],['Garnet','#942637']];
const dotColors={silver:'#c0c1bf',yellow:'#e0b465',rose:'#dd9f82',red:'#b4694e',white:'#cec7bb'};
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const defaults=()=>[{metal:'silver',stone:0,knots:[0,0,0]},{metal:'silver',stone:1,knots:[0,0,0]}];
// Bounds on all imported controls, including the sixteen-point memory contour.
// No text, raw media, pricing, staff keys or customer identifiers in the link.
export function readWave(v){
 if(!Array.isArray(v)||v.length!==2)return null;
 const clean=[];
 for(const input of v){
  if(!input||typeof input.metal!=='string'||!Object.hasOwn(metals,input.metal)||
     !Number.isInteger(input.stone)||!gems[input.stone])return null;
  const valid=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from(a).every(x=>Number.isInteger(x)&&Math.abs(x)<=100);
  if(!valid(input.knots,3)||input.contour!=null&&!valid(input.contour,16))return null;
  const {metal,stone,knots,contour}=input;
  clean.push({metal,stone,knots:knots.slice(),...(contour?{contour:contour.slice()}:{})})
 }
 return clean
}
function sample(values,t){
 const index=clamp(t,0,1)*(values.length-1),i=Math.floor(index),u=index-i;
 const at=k=>values[clamp(i+k,0,values.length-1)]/100;
 const m=at(i-1),a=at(i),b=at(i+1),p=at(i+2);
 return a+.5*u*((b-m)+u*((2*m-5*a+4*b-p)+u*(3*(a-b)+p-m)))
}
function delta(state,t){
 return .41*sample(state.knots,t)+(state.contour ? .36*sample(state.contour,t):0)
}
export function waveRing(state,i){
 const [name,color]=gems[state.stone],gem=!!state.stone;
 const c={metal:state.metal,karat:18,style:'flow',liquid:.17,profile:'round',finish:'polished',
  diameter:i?16.93:18.19,width:i?2.48:3.72,thickness:i?1.55:1.46,bare:!gem,
  outline:i?[.84,.81,.85,1,1.16,1,.86,.79,.83]:[.84,.77,.98,1.29,1.2,.85,.76,.79,.83],
  gems:gem?[{shape:'round',name,color,width:1.55,length:1.55}]:[]};
 if(gem)c.setting='flush';
 c.nestCurve=Array.from({length:128},(_,k)=>{
  const a=(k<64?k:k-128)*Math.PI/64,fade=Math.exp(-a*a*.6);
  const base=(i?1.07:1.48)*Math.sin(3*a+(i?1.52:.1));
  const change=delta(state,.5+a/Math.PI)*4.4;
  return +(fade*(base+change)).toFixed(3)
 });
 return {variant:0,c,...(gem?{package:'signature'}:{})}
}
export function voiceContour(pcm){
 const bins=Array.from({length:16},(_,i)=>{
  let sum=0,n=0;
  for(let j=Math.floor(i*pcm.length/16);j<Math.floor((i+1)*pcm.length/16);j++){sum+=pcm[j]*pcm[j];n++}
  return Math.sqrt(sum/Math.max(1,n))
 });
 const max=Math.max(...bins),min=Math.min(...bins);
 if(max-min<.0001)throw Error('Choose a recording with a clearer voice.');
 return bins.map(x=>Math.round((x-min)/(max-min)*170-85))
}
const angle='<svg aria-hidden="true" viewBox="0 0 14 24"><path d="m2 3 9 9-9 9"/></svg>';
function markup(staff){
 return `<section class="wDesign" aria-labelledby="wTitle">
  <div class="wVisual">
   <div class="wHeading"><span>Design together</span><h1 id="wTitle">One wave, two rings</h1></div>
   <div class="wScene">${[1,2].map(n=>'<canvas aria-label="Rotate ring '+n+' by dragging or using arrow keys" tabindex="0"></canvas>').join('')}</div>
   <div class="wLine" role="group" aria-label="Drag the three points to shape the wave">
    <svg viewBox="0 0 320 64" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke"/></svg>
    ${['Left shoulder','Crown','Right shoulder'].map(label=>'<button role="slider" aria-orientation="vertical" aria-valuemin="-100" aria-valuemax="100" aria-label="'+label+'"></button>').join('')}
   </div>
  </div>
  <div class="wControls">
   <div class="wTabs" role="group" aria-label="Which ring to edit"><button>Both</button><button>Ring 1</button><button>Ring 2</button></div>
   <button id="wMetal" class="wSetting" aria-haspopup="dialog">Metal<span></span>${angle}</button>
   <button id="wStone" class="wSetting" aria-haspopup="dialog">Stone<span></span>${angle}</button>
   <button id="wPlan">${staff?'Open in editor':'Plan our visit'}<svg aria-hidden="true" viewBox="0 0 30 24"><path d="M2 12h25M17 3l10 9-10 9"/></svg></button>
   <div class="wWays"><button id="wEdit">Edit rings</button><button id="wMemory">Add a memory</button><button id="wTools">Design tools</button></div>
   <div id="wMessage" role="status"></div>
  </div>
  <dialog id="wDialog" aria-labelledby="wChoice"><div><h2 id="wChoice"></h2><button aria-label="Close">×</button></div><section></section></dialog>
 </section>`
}
export function mountWave(root,{editor,scope,share,openMenu,liveWave}){
 const $=id=>root.querySelector('#'+id);
 const token=location.hash.slice(6);
 let first;
 if(location.hash.startsWith('#wave=')&&token.length<1024){
  try{first=readWave(JSON.parse(atob(token)))}catch{}
 }
 const invite=liveWave&&location.hash.match(/^#together=([a-f0-9]{48})$/)?.[1];
 const hasInvite=location.hash.startsWith('#together=');
 const previous=history.state?.wave;
 let rings=first||(Date.now()-previous?.time<2700000&&readWave(previous?.rings))||defaults();
 if(first||hasInvite)history.replaceState({...history.state,wave:{rings,time:Date.now()}},'',location.pathname+location.search+'#together');
 root.innerHTML=markup(scope);
 const dialog=$('wDialog'),panel=dialog.querySelector('section'),message=$('wMessage');
 if((!first&&location.hash.startsWith('#wave='))||(hasInvite&&!invite))message.textContent='This link is incomplete. Showing the original pair.';
 const canvases=[...root.querySelectorAll('.wScene canvas')],tabs=[...root.querySelectorAll('.wTabs button')];
 const line=root.querySelector('.wLine'),handles=[...line.querySelectorAll('button')],curves=line.querySelector('path');
 const pose=[{az:.08,elev:-.33,roll:-.19},{az:-.05,elev:-.30,roll:-.022}];
 let active=0,frame,timer,session,disposed=false,fast=false,pending=false;
 const selected=()=>active?[active-1]:[0,1];
 const label=()=>active?'Ring '+active:'Both rings';
 const remember=()=>history.replaceState({...history.state,wave:{rings,time:Date.now()}},'',location.pathname+location.search+'#together');
 const persist=()=>{remember();session?.changed()};
 const clear=()=>{dialog.close();panel.replaceChildren()};
 dialog.querySelector('button').onclick=clear;
 dialog.onclick=e=>{if(e.target===dialog){
  const b=dialog.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)clear()
 }};
 function present(title){
  $('wChoice').textContent=title;panel.replaceChildren();
  dialog.showModal()
 }
 function option(text,run,swatch,chosen){
  const b=document.createElement('button');
  b.textContent=text;
  if(swatch){b.className='wOption';b.style.setProperty('--wDot',swatch)}
  if(chosen!==undefined)b.setAttribute('aria-pressed',String(chosen));
  b.onclick=run;panel.append(b);return b
 }
 function caption(text){
  const p=document.createElement('p');p.textContent=text;panel.append(p);return p
 }
 function paint(quick=true){
  clearTimeout(timer);
  fast=quick;
  if(frame)return;
  frame=requestAnimationFrame(()=>{
   frame=0;
   if(disposed)return;
   for(const [i,t] of canvases.entries()){
    const w=Math.round(Math.min(fast?380:1040,Math.max(fast?280:500,t.clientWidth*Math.max(2,devicePixelRatio))));
    if(t.width!==w){t.width=w;t.height=Math.round(.7*w)}
    const {c,variant}=waveRing(rings[i],i);
    window.drawRing(t,c,variant,{...pose[i],light:{mode:'boutique',angle:.18},zoom:1.02,quick:fast});
    t.dataset.ready=fast?'preview':'yes'
   }
   if(fast)timer=setTimeout(()=>paint(false),220)
  })
 }
 const observer=window.ResizeObserver&&new ResizeObserver(()=>paint());
 observer?.observe(canvases[0]);
 function lineY(t){
  const states=selected().map(i=>rings[i]);
  const change=states.reduce((sum,r)=>sum+delta(r,t),0)/states.length;
  return clamp(35-18*Math.cos((t-.5)*2.7*Math.PI)-49*change,4,60)
 }
 function drawLine(){
  curves.setAttribute('d',Array.from({length:101},(_,n)=>(n?'L':'M')+3.2*n+' '+lineY(n/100)).join(''));
  handles.forEach((b,n)=>{
   b.style.left=n*50+'%';b.style.top=100*lineY(n/2)/64+'%';
   const values=selected().map(i=>rings[i].knots[n]);
   b.setAttribute('aria-valuenow',String(Math.round(values.reduce((a,b)=>a+b,0)/values.length)))
  })
 }
 function sync(){
  const states=selected().map(i=>rings[i]),first=states[0];
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
  canvases.forEach((t,i)=>t.classList.toggle('wInactive',!!active&&i!==active-1));
  $('wMetal').querySelector('span').textContent=states.every(s=>s.metal===first.metal)?metals[first.metal]:'Mixed metals';
  const stones=[...new Set(states.map(s=>s.stone).filter(Boolean))];
  const [name,color]=stones.length>1?['Two stones','transparent']:gems[stones[0]||0];
  const value=$('wStone').querySelector('span');value.textContent=name;
  value.classList.toggle('wOption',stones.length===1);value.style.setProperty('--wDot',color);
  drawLine();paint()
 }
 function setKnot(n,v){
  for(const i of selected())rings[i].knots[n]=clamp(Math.round(v),-100,100);
  drawLine();paint()
 }
 for(const [n,b] of handles.entries()){
  let drag;
  b.onpointerdown=e=>{
   if(e.button||drag)return;
   drag={y:e.clientY,start:Number(b.getAttribute('aria-valuenow'))};b.setPointerCapture(e.pointerId)
  };
  b.onpointermove=e=>{if(b.hasPointerCapture(e.pointerId)&&drag)setKnot(n,drag.start+(drag.y-e.clientY)*320/line.clientHeight)};
  b.onlostpointercapture=()=>{drag=null;persist()};
  b.onkeydown=e=>{
   const d={ArrowUp:5,ArrowRight:5,ArrowDown:-5,ArrowLeft:-5}[e.key];
   if(d){e.preventDefault();setKnot(n,Number(b.getAttribute('aria-valuenow'))+d);persist()}
  }
 }
 for(const [i,t] of canvases.entries()){
  let drag;
  const turn=(x,y)=>{pose[i].az-=x*.017;pose[i].elev=clamp(pose[i].elev+y*.017,-1.55,1.55);paint()};
  t.onpointerdown=e=>{if(!e.button&&!drag){drag=e;t.setPointerCapture(e.pointerId)}};
  t.onpointermove=e=>{if(drag?.pointerId===e.pointerId){turn(e.clientX-drag.clientX,e.clientY-drag.clientY);drag=e}};
  t.onlostpointercapture=()=>{drag=null};
  t.onkeydown=e=>{
   const v={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];
   if(v){e.preventDefault();turn(...v)}
  }
 }
 tabs.forEach((b,i)=>b.onclick=()=>{active=i;sync()});
 function choices(field){
  const stone=field==='stone';
  present((stone?'Stone':'Metal')+' · '+label());
  if(stone)caption(active?'The jeweller will confirm size, availability and price.':'Choose one stone for each ring. Select Ring 1 or Ring 2 to change them separately.');
  const items=stone?gems.map(([name,color],key)=>[key,name,color]):Object.entries(metals).map(([key,name])=>[key,name,dotColors[key]]);
  for(const [key,name,color] of items)option(name,()=>{
   for(const i of selected())rings[i][field]=key;
   persist();clear();sync()
  },color,selected().every(i=>rings[i][field]===key))
 }
 $('wStone').onclick=()=>choices('stone');
 $('wMetal').onclick=()=>choices('metal');
 function memory(){
  present('A wave of your own');
  caption('Trace a coastline or a mountain ridge from left to right, or choose a short voice note. Its shape will flow through '+label().toLowerCase()+'.');
  const pad=document.createElement('canvas');pad.width=640;pad.height=224;pad.className='wSketch';
  panel.append(pad);
  const ctx=pad.getContext('2d');
  let trace=null,draft=null;
  const preview=arr=>{
   ctx.clearRect(0,0,640,224);ctx.beginPath();ctx.strokeStyle='#874c26';ctx.lineWidth=3;ctx.lineJoin='round';
   arr.forEach((v,j)=>ctx.lineTo(j*640/(arr.length-1),112-v));ctx.stroke()
  };
  preview(Array(16).fill(0));
  const photo=document.createElement('input');photo.type='file';photo.accept='image/jpeg,image/png,image/webp';photo.hidden=true;panel.append(photo);
  option('Trace over my photo',()=>photo.click());
  let photoURL='';
  const release=()=>{if(photoURL)URL.revokeObjectURL(photoURL);photoURL=''};
  dialog.addEventListener('close',release,{once:true});
  photo.onchange=()=>{
   const f=photo.files?.[0];if(!f)return;
   if(f.size>16000000||!['image/jpeg','image/png','image/webp'].includes(f.type)){
    info.textContent='Choose a JPEG, PNG or WebP under 16 MB.';return
   }
   release();photoURL=URL.createObjectURL(f);
   pad.style.backgroundImage='linear-gradient(#ffffff50,#ffffff50),url("'+photoURL+'")';
   pad.style.backgroundSize='contain';pad.style.backgroundRepeat='no-repeat';pad.style.backgroundPosition='center';
   info.textContent='Trace the line on the photo from left to right. Only the curve becomes part of your design. Your photo stays here.'
  };
  const file=document.createElement('input');file.type='file';file.accept='audio/*';file.hidden=true;panel.append(file);
  const load=option('Choose a voice note',()=>file.click());
  const info=caption('Use a short clip under 3 MB. Only the curve becomes part of your design. Audio stays on this device.');
  const apply=option('Apply curve',()=>{
   for(const i of selected()){rings[i].contour=draft.slice();rings[i].knots=[0,0,0]}
   clear();persist();sync()
  });apply.disabled=true;
  const reset=option('Restore original wave',()=>{
   for(const i of selected()){delete rings[i].contour;rings[i].knots=[0,0,0]}
   clear();persist();sync()
  });
  function point(e){
   const b=pad.getBoundingClientRect(),x=clamp(Math.round((e.clientX-b.left)*15/b.width),0,15),y=clamp(Math.round(112-(e.clientY-b.top)*224/b.height),-100,100);
   if(!trace)draft=Array(16).fill(y);
   else if(trace.x!==x){
    const lo=Math.min(x,trace.x),hi=Math.max(x,trace.x);
    for(let j=lo;j<=hi;j++)draft[j]=Math.round(trace.y+(j-trace.x)*(y-trace.y)/(x-trace.x))
   }
   draft[x]=y;trace={x,y};preview(draft);apply.disabled=false
  }
  pad.onpointerdown=e=>{if(!e.button&&!load.disabled){pad.setPointerCapture(e.pointerId);point(e)}};
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))point(e)};
  pad.onlostpointercapture=()=>{trace=null};
  file.onchange=async()=>{
   const f=file.files?.[0];if(!f)return;
   file.value='';apply.disabled=load.disabled=reset.disabled=true;info.textContent='Reading audio on this device…';
   try{
    if(f.size>3000000)throw Error('Clip too large');
    const audio=new OfflineAudioContext(1,1,8000),data=await audio.decodeAudioData(await f.arrayBuffer());
    if(data.duration>60)throw Error('Choose a shorter clip');
    draft=voiceContour(data.getChannelData(0));preview(draft);apply.disabled=false;
    info.textContent='The curve follows the changing volume of your voice. Your recording stays on this device.'
   }catch{info.textContent='Choose a clear recording under one minute and 3 MB, or draw a line above.'}
   finally{load.disabled=reset.disabled=false}
  }
 }
 $('wMemory').onclick=memory;
 async function next(plan=false,advanced=false){
  if(pending)return;
  pending=true;message.textContent='';
  try{
   const token=await encodePass({rings:rings.map(waveRing),active:active===2?1:0});
   if(disposed)return;
   const target=editor(advanced?'designer':'client',plan&&!scope?{plan:1}:{});
   location.assign(target+'#ring='+token)
  }catch{message.textContent='Could not open the design. Please try again.'}
  finally{pending=false}
 }
 $('wPlan').onclick=()=>next(true);
 $('wEdit').onclick=()=>{
  present('Edit your rings');
  caption('Drag a ring to rotate it. Move the points on the line to adjust its shape. Ring sizes are estimates until you measure.');
  option('Guided editor',()=>next());
  option('Advanced editor',()=>next(false,true));
  option('Restore original pair',()=>{rings=defaults();active=0;clear();persist();sync()})
 };
 $('wTools').onclick=openMenu;
 const copy=()=>share('#wave='+btoa(JSON.stringify(rings)));
 sync();
 session=liveWave?.({invite,share:copy,get:()=>readWave(rings),apply:next=>{rings=readWave(next);remember();sync()},
  locked:()=>dialog.open||line.matches(':active')});
 return {
  share:()=>session?session.open():copy(),
  end(){disposed=true;session?.dispose();observer?.disconnect();cancelAnimationFrame(frame);clearTimeout(timer);if(dialog.open)clear()}
 }
}
