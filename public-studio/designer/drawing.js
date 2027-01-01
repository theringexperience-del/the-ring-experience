// The pad describes the front of the shank. Only measured sections enter a
// design, so undo, sharing and metal estimates use the normal ring model.
;(()=>{
'use strict';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const round=n=>+n.toFixed(3);
const blend=t=>t*t*(3-2*t);
const row=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
function sample(line,u){
 const x=clamp(u,0,1)*(line.length-1),i=Math.floor(x);
 return line[i]+((line[i+1]??line[i])-line[i])*(x-i)
}
function wrap(line){
 return row(128,i=>{
  const a=(i<64?i:i-128)*Math.PI/64;
  const u=.5+.5*Math.sin(clamp(a,-Math.PI/2,Math.PI/2));
  const fade=blend(clamp(1-(Math.abs(a)-Math.PI/2)/.75,0,1));
  return round(clamp(sample(line,u)*fade,-6,6))
 })
}
// Resample in both directions. A short stroke replaces just that part of
// the line, feathering into the previous shape on either side.
function paintStroke(stroke,x,y){
 const {points,last}=stroke;
 const a=last?.x??x,b=last?.y??y;
 const steps=Math.ceil(Math.abs(x-a));
 for(let i=0;i<=steps;i++){
  const u=steps?i/steps:1;
  points[Math.round(a+(x-a)*u)]=b+(y-b)*u
 }
 stroke.last={x,y};
 const radius=stroke.taper?1.3:5;
 return stroke.start.map((v,i)=>{
  let sum=0,total=0,weight=0;
  for(let j=Math.max(0,Math.ceil(i-radius));j<=Math.min(points.length-1,i+radius);j++){
   if(points[j]==null)continue;
   const f=blend(1-Math.abs(i-j)/radius);
   sum+=points[j]*f;total+=f;weight=Math.max(weight,f)
  }
  return total?round(v+(sum/total-v)*weight):v
 })
}
function open({model,head=model.match??0,commit}){
 const dialog=document.createElement('dialog');
 dialog.className='ringDraw';dialog.setAttribute('aria-labelledby','rdTitle');
 dialog.innerHTML=`
  <div class="rdTop"><h2 id="rdTitle">Draw your ring</h2>
   <button id="rdClose" type="button" aria-label="Cancel drawing">×</button></div>
  <div class="rdView">
   <canvas id="rdPreview" tabindex="0" aria-label="3D preview. Drag to rotate."></canvas>
   <span>Drag to rotate</span>
   <label id="rdGems"><input type="checkbox" checked>Include stones</label>
  </div>
  <div class="rdEdit">
   <div class="rdTools">
    <div role="group" aria-label="Drawing tool"><button id="rdCurve" aria-pressed="true">Curve</button><button id="rdTaper" aria-pressed="false">Taper</button></div>
    <button id="rdUndo" disabled>Undo</button><button id="rdReset">Reset</button>
   </div>
   <p id="rdHelp"></p>
   <canvas id="rdPad" tabindex="0" aria-label="Band drawing pad. Use left and right arrows to choose a point, up and down to move it." aria-describedby="rdHelp"></canvas>
   <label class="rdSize">Base width<input id="rdWidth" type="range" min="1.2" step=".1" aria-label="Base band width in millimetres"><output id="rdValue" for="rdWidth"></output></label>
  </div>
  <div class="rdFoot"><button class="primary" id="rdApply" disabled>Use this ring</button></div>`;
 const el=id=>dialog.querySelector('#rd'+id);
 const pad=el('Pad'),bar=el('Width'),stones=el('Gems').querySelector('input');
 const hasGems=!model.bare&&!!model.gems?.length;
 el('Gems').hidden=!hasGems;
 // Local thickness edits remain in the draft. Exclude them from the
 // initial width samples so the same zone is never applied twice.
 const source=window.bandSweep({...model,zones:null,sculpt:null},head);
 const initial={
  curve:row(65,i=>round(clamp(source.at(Math.asin(i/32-1)).sweep,-6,6))),
  taper:row(9,i=>round(clamp(source.at((i-4)*Math.PI/8).breadth/model.width,.55,2.2))),
  width:model.width,bare:!!model.bare
 };
 let state=initial,stroke,tool='curve',point=null,spin,timer=0;
 const undo=[];
 const base=window.ShapeLab.template(model,'classic');
 function design(){
  if(state===initial)return {cfg:model,v:head};
  const shaping=state.curve!==initial.curve||state.taper!==initial.taper;
  const keep=shaping&&model.widthCurve?.length===32&&!state.reset;
  const cfg=window.ShapeLab.scaleBand(shaping&&!keep?base:model,'width',state.width);
  cfg.bare=state.bare;
  if(keep){
   // Apply only the stroke delta. Preserve the measured width and path
   // on the far side, even for a small correction on one shoulder.
   const delta=wrap(state.curve.map((v,i)=>v-initial.curve[i]));
   cfg.nestCurve=delta.map((v,i)=>round(clamp((model.nestCurve?.[i]||0)+v,-6,6)));
   cfg.widthCurve=model.widthCurve.map((v,i)=>{
    const a=(i<16?i:i-32)/16;
    const fade=blend(clamp(1-(Math.abs(a)-.5)/.18,0,1));
    const k=sample(state.taper,.5+a)/sample(initial.taper,.5+a);
    return round(clamp(v*(1+(k-1)*fade),.5,1.9))
   })
  }else if(shaping){
   delete cfg.widthCurve;
   delete cfg.sweep;delete cfg.flare;delete cfg.nestGap;
   cfg.outline=state.taper.slice();
   cfg.nestCurve=state.curve===initial.curve&&model.style==='classic'&&!model.sweep&&model.nestCurve?
    model.nestCurve.slice():wrap(state.curve)
  }
  return {cfg,v:state.bare?0:head}
 }
 function draw(){
  const w=pad.clientWidth,h=pad.clientHeight;
  if(!w||!h)return;
  const dpr=clamp(devicePixelRatio,1,3),ctx=pad.getContext('2d');
  pad.width=Math.round(w*dpr);pad.height=Math.round(h*dpr);
  ctx.scale(dpr,dpr);
  const taper=tool==='taper',left=14,right=w-14,mid=h/2;
  const x=u=>left+(right-left)*u;
  const scale=mid/(6+state.width*.65);
  const y=u=>taper?mid:mid-sample(state.curve,u)*scale;
  const half=u=>taper?mid*.41*sample(state.taper,u):
   state.width*.5*scale*sample(state.taper,.5+Math.asin(2*u-1)/Math.PI);
  ctx.beginPath();
  for(let i=0;i<9;i++){const px=x(i/8);ctx.moveTo(px,0);ctx.lineTo(px,h)}
  ctx.moveTo(0,mid);ctx.lineTo(w,mid);ctx.strokeStyle='#e6dfd4';ctx.stroke();
  const fill=ctx.createLinearGradient(0,0,w,h);
  ['#d5b285','#f6e2ba','#cfa978','#f1d8b2'].forEach((c,i)=>fill.addColorStop(i/3,c));
  ctx.beginPath();
  for(let i=0;i<=128;i++){const u=i/128;ctx.lineTo(x(u),y(u)-half(u))}
  for(let i=128;i>=0;i--){const u=i/128;ctx.lineTo(x(u),y(u)+half(u))}
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#ac7a43';ctx.stroke();
  ctx.beginPath();
  for(let i=0;i<=128;i++){const u=i/128;ctx.lineTo(x(u),y(u))}
  ctx.setLineDash(taper?[3,4]:[]);ctx.lineWidth=1.8;ctx.strokeStyle='#654428';ctx.stroke();ctx.setLineDash([]);
  function dot(u,dy=0,active=false){
   ctx.beginPath();ctx.arc(x(u),y(u)+dy,active?6:4,0,2*Math.PI);
   ctx.fillStyle=active?'#49311e':'#fffaf2';ctx.fill();ctx.stroke()
  }
  if(taper)for(let i=0;i<9;i++){const u=i/8;dot(u,-half(u),point===i);dot(u,half(u),point===i)}
  else{dot(0);dot(1);if(point!=null)dot(point/64,0,true)}
 }
 function refresh(){
  draw();
  el('Undo').disabled=!undo.length;
  el('Apply').disabled=state===initial;
  bar.value=state.width;el('Value').textContent=state.width+' mm';stones.checked=!state.bare;
  // Keep pen input responsive on phones using the CPU renderer.
  if(!timer)timer=setTimeout(()=>{timer=0;spin?.change(design())},stroke?75:32)
 }
 function checkpoint(){
  if(undo.at(-1)!==state)undo.push(state);
  if(undo.length>40)undo.shift()
 }
 function select(next){
  if(stroke)return;
  tool=next;point=null;
  const taper=next==='taper';
  el('Curve').setAttribute('aria-pressed',String(!taper));
  el('Taper').setAttribute('aria-pressed',String(taper));
  el('Help').textContent=taper?'Draw either edge. Move away from the centre line to add width.':
   'Draw across the band to shape its front. Redraw any part to refine it.';
  draw()
 }
 function trace(e){
  if(!stroke||stroke.id!==e.pointerId)return;
  const r=pad.getBoundingClientRect();
  const u=clamp((e.clientX-r.left-14)/(r.width-28),0,1);
  const y=1-2*(e.clientY-r.top)/r.height;
  const n=stroke.start.length-1;
  const value=stroke.taper?clamp(Math.abs(y)/.41,.55,2.2):clamp(y*(6+state.width*.65),-6,6);
  state={...state,[tool]:paintStroke(stroke,u*n,value)};
  refresh()
 }
 pad.onpointerdown=e=>{
  if(stroke||e.button!==0)return;
  pad.setPointerCapture(e.pointerId);point=null;checkpoint();
  const start=state[tool];
  stroke={id:e.pointerId,start,points:new Array(start.length),taper:tool==='taper'};
  trace(e)
 };
 pad.onpointermove=trace;
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
  if(!stroke||stroke.id!==e.pointerId)return;
  if(e.type==='pointerup')trace(e);
  stroke=null;refresh()
 };
 pad.onkeydown=e=>{
  if(stroke||!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
  e.preventDefault();const line=state[tool],n=line.length-1;
  point??=n/2;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   point=clamp(point+(e.key==='ArrowLeft'?-1:1),0,n);draw();return
  }
  checkpoint();const taper=tool==='taper',dir=e.key==='ArrowUp'?1:-1;
  const value=taper?clamp(line[point]+dir*.05,.55,2.2):clamp(line[point]+dir*.2,-6,6);
  state={...state,[tool]:paintStroke({start:line,points:new Array(line.length),taper},point,value)};refresh()
 };
 el('Curve').onclick=()=>select('curve');
 el('Taper').onclick=()=>select('taper');
 el('Undo').onclick=()=>{if(!stroke&&undo.length){state=undo.pop();refresh()}};
 el('Reset').onclick=()=>{
  if(stroke)return;
  checkpoint();state={...initial,reset:true,curve:Array(65).fill(0),taper:Array(9).fill(1)};
  select('curve');refresh()
 };
 dialog.onkeydown=e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
   e.preventDefault();e.stopPropagation();if(!e.shiftKey)el('Undo').click()
  }
 };
 bar.max=Math.max(15,Math.ceil(model.width));
 let sliding=false;
 bar.oninput=()=>{
  if(!sliding){checkpoint();sliding=true}
  state={...state,width:Number(bar.value)};refresh()
 };
 bar.onchange=bar.onblur=()=>{sliding=false};
 stones.onchange=()=>{checkpoint();state={...state,bare:!stones.checked};refresh()};
 el('Close').onclick=()=>dialog.close();
 el('Apply').onclick=()=>{
  if(stroke||state===initial)return;
  const {cfg,v}=design(),pose={...spin.angle};
  dialog.close();commit(cfg,v,null,pose)
 };
 document.body.append(dialog);dialog.showModal();
 const observer=new ResizeObserver(draw);observer.observe(pad);
 dialog.onclose=()=>{clearTimeout(timer);observer.disconnect();spin.dispose();dialog.remove()};
 spin=window.StudioDisplay.rotate(el('Preview'),design(),{az:0,elev:.37,roll:0,zoom:1});
 select('curve');refresh()
}
window.RingDrawing={open};
})();
