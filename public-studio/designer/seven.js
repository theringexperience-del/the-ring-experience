// Ring Studio 8.0
const sevenPose={az:.13,elev:.45,roll:-.08,zoom:.98};
const sevenActions=[['evolve','cube','Explore styles'],['light','sliders','Lighting'],['lens','expand','Loupe'],['contour','round','Contour band']];
function sevenPackage(id,model){
 const cfg=plainBand(model);
 if(id==='essential')return {cfg,v:0};
 cfg.bare=false;
 cfg.gems=[edStone('Blue sapphire','oval',6.5,5)];
 if(id==='ceremony'){
  for(const side of ['left','right'])cfg.gems.push({...edStone('Diamond','round',3),side,mount:'claw',offset:side==='left'?.5:-.5});
  return {cfg,v:1}
 }
 return {cfg,v:0}
}
function sevenEvolve(){
 const variations=[
  ['Minimal','classic','polished','round',{}],
  ['Vintage','rope','polished','round',{twist:2}],
  ['Organic','melt','hammered','round',{liquid:1.12}],
  ['Sculptural','dome','satin','round',{outline:[1,1,1.03,1.34,1.58,1.34,1.03,1,1]}],
  ['Contemporary','ridge','brushed','knife',{}],
  ['Asymmetric','flow','polished','round',{sweep:1.4,outline:[1,.94,.9,1.06,1.4,1.55,1.2,1,1]}]
 ];
 const items=variations.map(([name,style,finish,profile,tuning])=>{
  const cfg={...shapedCopy(c,style),finish,profile};
  for(const k of ['liquid','outline','sweep','twist','flare'])delete cfg[k];
  return {name,model:{c:Object.assign(cfg,tuning),variant:currentHead()}}
 });
 show(title('Explore styles')+'<p>Six versions of your ring. Keep your measurements and stones. Undo restores the previous design.</p><div class="sevenStyles">'+items.map(({name})=>'<button><canvas width="384" height="280"></canvas>'+name+'</button>').join('')+'</div>','vDialog');
 previews(items);
 modal.querySelectorAll('.sevenStyles button').forEach((b,i)=>b.onclick=()=>{
  placeRing(items[i].model);close();redraw()
 })
}
function sevenLight(){
 const {mode,angle}=StudioDisplay.getLight();
 const sources=window.ringLights;
 const degrees=rad=>Math.round(Math.atan2(Math.sin(rad),Math.cos(rad))*180/Math.PI);
 show(title('View in different light')+'<div class="sevenStage"><canvas id="sevenLit" aria-label="Rotate the ring to inspect reflections"></canvas></div>'+
 '<div class="sevenSwitch lightScenes" role="group" aria-label="Lighting">'+sources.map(({mode,name})=>'<button type="button" data-source="'+mode+'">'+name+'</button>').join('')+'</div>'+
 '<label>Light direction <output id="sevenDegree" for="sevenSun"></output><input type="range" id="sevenSun" aria-label="Light direction" min="-180" max="180"></label>'+
 '<button class="primary edWide" data-do="close">Back to design</button>','vDialog');
 const ctrl=StudioDisplay.rotate($('sevenLit'),{cfg:c,v:currentHead()},{...stage.angle,zoom:1});
 const slider=$('sevenSun'),buttons=[...modal.querySelectorAll('[data-source]')];
 let source=mode;
 function update(value){
  for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.source===source);
  slider.value=value;
  $('sevenDegree').textContent=value+'°';
  slider.setAttribute('aria-valuetext',value+' degrees')
 }
 for(const b of buttons)b.onclick=()=>{
  const option=sources.find(o=>o.mode===b.dataset.source);
  source=option.mode;
  update(degrees(option.angle));
  StudioDisplay.setLight(source,option.angle)
 };
 slider.oninput=()=>{update(slider.value);StudioDisplay.setLight(source,+slider.value*Math.PI/180)};
 update(degrees(angle));disposeGuide=()=>ctrl.dispose()
}
async function sevenPortrait(){
 const ctrl=StudioDisplay.controller($('workRing'));
 const t=canvas(2160,1800),design=ctrl?.design||{cfg:c,v:currentHead()};
 show(title('Studio portrait')+'<div id="sevenPrint" class="sevenStage"></div><p id="sevenPrinting" role="status">Rendering at 2160 × 1800…</p><button disabled id="sevenSave" class="primary edWide">Save PNG</button>','vDialog');
 $('sevenPrint').append(t);
 try{
  await StudioDisplay.exportView(t,design,{...ctrl?.angle,zoom:1},{current:()=>t.isConnected});
  if(!t.isConnected)return;
  const ctx=t.getContext('2d'),background=getComputedStyle(document.body).getPropertyValue('--seven-paper').trim()||'#fbf7f0';
  ctx.globalCompositeOperation='destination-over';ctx.fillStyle=background;ctx.fillRect(0,0,t.width,t.height);
  $('sevenPrinting').textContent='2160 × 1800 · '+metalName(design.cfg);
  $('sevenSave').disabled=false;
  $('sevenSave').onclick=()=>t.toBlob(blob=>blob?download(blob,'Ring-Studio-7.png'):toast('Image unavailable.'),'image/png')
 }catch(e){if(t.isConnected)fail(e)}
}
function sevenTap(hit){
 if(!hit||modal.open||invalidPlan())return;
 if(hit.part==='band'||c.bare){
  show(title('Edit band')+'<p>'+esc(metalName(c))+' · '+c.width+' × '+c.thickness+' mm</p>'+
    (guided?'<div class="sevenSwitch">'+[0,5,1,3].map(k=>'<button data-seven-step="'+k+'">'+esc(tr(edSteps[k]))+'</button>').join('')+'</div>':'')+
    edGroup([['carve','sculpt',sixLabel(3)],['evolve','cube','Explore styles'],['engrave','pen',tr('engrave')],['contour','round','Contour band']]),'vDialog');
  for(const b of modal.querySelectorAll('[data-seven-step]'))b.onclick=()=>{close();edShowStep(+b.dataset.sevenStep)};
  return
 }
 const index=clamp(hit.index||0,0,c.gems.length-1);
 if(guided)edShowStep(2);
 arrangeStones(index,hit.part)
}
function sevenLens(x,y){
 const t=$('workRing'),host=$('workStage'),ctrl=StudioDisplay.controller(t);
 if(!ctrl||$('sevenLens'))return;
 host.insertAdjacentHTML('beforeend','<div id="sevenLens"><canvas width="450" height="450"></canvas><button aria-label="Close loupe">'+I('close')+'</button></div>');
 const panel=$('sevenLens'),lens=panel.firstChild;
 let job=0,render,timer;
 function move(x,y){
  const r=t.getBoundingClientRect(),box=panel.getBoundingClientRect(),d=lens.offsetWidth;
  const cx=clamp(x??r.left+r.width/2,r.left,r.right),cy=clamp(y??r.top+r.height*.32,r.top,r.bottom);
  lens.style.left=clamp(cx-box.left-d/2,0,box.width-d)+'px';
  lens.style.top=clamp(cy-box.top-d/2,0,box.height-d)+'px';
  const k=Math.min(r.width/t.width,r.height/t.height),s=d/k/2.6;
  const ctx=lens.getContext('2d');ctx.clearRect(0,0,450,450);
  ctx.drawImage(t,(cx-r.left-r.width/2)/k+(t.width-s)/2,(cy-r.top-r.height/2)/k+(t.height-s)/2,s,s,0,0,450,450);
  const ticket=++job;clearTimeout(timer);
  timer=setTimeout(()=>ctrl.magnify(lens,cx,cy,2.6,{current:()=>panel.isConnected&&job===ticket}).catch(()=>{}),80)
 }
 function exit(){
  clearTimeout(timer);cancelAnimationFrame(render);job++;panel.remove();document.removeEventListener('keydown',escape)
 }
 function escape(e){if(e.key==='Escape')exit()}
 document.addEventListener('keydown',escape);
 panel.lastChild.onclick=exit;
 panel.onpointerdown=e=>{if(!e.target.closest('button')){panel.setPointerCapture(e.pointerId);move(e.clientX,e.clientY)}};
 panel.onpointermove=e=>{
  if(e.target.closest('button'))return;
  cancelAnimationFrame(render);render=requestAnimationFrame(()=>move(e.clientX,e.clientY))
 };
 panel.ondblclick=exit;move(x,y)
}
function sevenGestures(){
 const t=$('workRing'),tools=document.querySelector('.workTools');
 const lightButton='<button class="sevenLight" type="button" aria-label="Studio lighting" title="Lighting" data-ed="light"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg></button>';
 if(guided)tools.insertAdjacentHTML('afterbegin',lightButton+'<button class="sevenLight" data-ed="lens" aria-label="Magnifying loupe"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg></button>');
 else $('homeView').insertAdjacentHTML('beforebegin',lightButton);
 if(guided)tools.querySelector('span').insertAdjacentHTML('afterend','<button type="button" data-ed="arrange" id="sevenMove" hidden>Place stones</button>');
 const touches=new Set();
 let start,hold,wait,last,compare;
 function stop(){
  clearTimeout(hold);start=null;compare?.remove();compare=null;t.style.opacity=''
 }
 // Safari can suspend a long press without delivering pointerup.
 // Restore the actual ring even if a comparison is still being drawn.
 function endTouch(){
  clearTimeout(wait);last=null;touches.clear();stop()
 }
 window.addEventListener('pagehide',endTouch);
 document.addEventListener('visibilitychange',endTouch);
 function previous(){
  const original=trail[position-1],ctrl=StudioDisplay.controller(t);
  if(!original||!ctrl||!start)return;
  start=null;
  const r=t.getBoundingClientRect(),box=$('workStage').getBoundingClientRect();
  const a=canvas(t.width,t.height);
  const layer=document.createElement('div');layer.id='sevenBefore';layer.append(a);layer.insertAdjacentHTML('beforeend','<b>Previous design</b>');
  Object.assign(layer.style,{width:r.width+'px',height:r.height+'px',left:(r.left-box.left)+'px',top:(r.top-box.top)+'px',visibility:'hidden'});
  $('workStage').append(layer);compare=layer;
  StudioDisplay.exportView(a,{cfg:original.cfg,v:original.cfg.bare?0:original.head||0},{...ctrl.angle,camera:ctrl.camera},{current:()=>compare===layer}).then(()=>{
   if(compare===layer){layer.style.visibility='';t.style.opacity='0'}
  }).catch(()=>{if(compare===layer)stop()})
 }
 t.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  touches.add(e.pointerId);clearTimeout(wait);stop();
  if(touches.size>1){last=null;return}
  start={x:e.clientX,y:e.clientY,time:performance.now()};hold=setTimeout(previous,450)
 });
 t.addEventListener('pointermove',e=>{
  if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>7){last=null;stop()}
 });
 for(const event of ['pointercancel','lostpointercapture','pointerup'])t.addEventListener(event,e=>{
  if(!touches.delete(e.pointerId))return;
  const pt=start;stop();
  if(!pt||event!=='pointerup'||performance.now()-pt.time>420)return;
  if(last&&pt.time-last.time<310&&Math.hypot(last.x-pt.x,last.y-pt.y)<32){
   last=null;sevenLens(pt.x,pt.y);return
  }
  last=pt;
  wait=setTimeout(()=>{
   last=null;
   if(!modal.open&&!$('sevenLens'))sevenTap(StudioDisplay.controller(t)?.hit(pt.x,pt.y))
  },250)
 });
 t.title='Tap to edit · Drag to rotate · Double-tap for the loupe · Hold to see your previous design'
}
// Use the outer band edge and the projected footprint of each setting.
// A short smooth envelope across neighbouring samples rounds the indentation.
function sevenContourRing(a,head,width,gap){
 const sweep=window.bandSweep(a,head),seats=window.gemMounts(a,head,sweep);
 const raw=Array.from({length:128},(_,i)=>{
  const angle=(i<64?i:i-128)*Math.PI/64,f=sweep.at(angle);
  let edge=f.sweep+f.width/2;
  for(const m of seats){
   const dx=Math.abs(Math.atan2(Math.sin(angle-m.angle),Math.cos(angle-m.angle)))*m.ro;
   const reach=(m.span+.85)*(m.kind==='halo'?1.2:1);
   if(dx<reach)edge=Math.max(edge,m.centre+(m.across+.85)*Math.sqrt(1-(dx/reach)**2))
  }
  return edge-a.width/2
 });
 const nestCurve=raw.map((n,i)=>num(clamp(Math.max(n,...raw.map((v,j)=>{
  const d=Math.min(Math.abs(j-i),128-Math.abs(j-i));
  return v-.052*d*d
 })),-40,40),3));
 return {...newRing(),bare:true,diameter:a.diameter,width,thickness:clamp(a.thickness,1.2,2.2),
  metal:a.metal,karat:a.karat,finish:a.finish,nestCurve,nestGap:gap}
}
function sevenStack(primary,secondary,dir=1){
 return {cfg:secondary.c,v:secondary.variant,offset:dir*((primary.c.width+secondary.c.width)/2+(primary.c.nestGap??secondary.c.nestGap??.25))}
}
function sevenPairPanel(){
 return slots[1].model.c.nestCurve?'<div class="sevenStage"><canvas id="sevenTogether" width="810" height="510" aria-label="Stacked pair"></canvas></div>'+edButton('contour','round','Refit contour band','secondary edWide'):''
}
function sevenPairView(){
 const t=$('sevenTogether');if(!t)return;
 const [a,b]=slots.map(s=>s.model);
 StudioDisplay.exportView(t,{cfg:a.c,v:a.variant},{...sevenPose,stack:sevenStack(a,b)},{current:()=>t.isConnected}).catch(fail)
}
function sevenContour(){
 remember();
 const existing=slots[1]?.model.c;
 if(existing&&!existing.nestCurve)return pairRings();
 const a=slots[0].model;
 show(title('Fit a contour band')+'<div class="sevenStage"><canvas width="810" height="510" aria-label="Preview of ring and matching band" id="sevenTogether"></canvas></div><div class="sevenSwitch" id="sevenAngle"><button>Front</button><button>Angle</button><button>Side</button></div>'+
 '<label>Gap <output id="sevenGapLabel"></output><input type="range" id="sevenGap" min="0" max="2" step=".05" value="'+(existing?.nestGap??.25)+'"></label>'+
 '<label>Band width <output id="sevenWidthLabel"></output><input type="range" id="sevenWidth" min="1.2" max="6" step=".1" value="'+(existing?.width??2)+'"></label>'+
 '<p>The curve follows your ring and settings. Ask the jeweller to check clearance before making the pair.</p>'+
 '<button id="sevenFit" class="primary edWide">'+(existing?'Refit ring B':'Add as ring B')+'</button>','vDialog');
 const t=$('sevenTogether'),gap=$('sevenGap'),width=$('sevenWidth'),buttons=[...$('sevenAngle').children];
 let b,rev=0,angle=1,frame,refine;
 function update(){
  const token=++rev;
  $('sevenWidthLabel').textContent=width.value+' mm';$('sevenGapLabel').textContent=gap.value+' mm';
  const cfg=sevenContourRing(a.c,a.variant,+width.value,+gap.value);
  b=existing?{c:{...existing,nestGap:cfg.nestGap,nestCurve:cfg.nestCurve,width:cfg.width,diameter:cfg.diameter},variant:slots[1].model.variant}:{c:cfg,variant:0};
  buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',angle===i));
  const pose={...[viewData[1],sevenPose,{az:1.3,elev:.22,roll:0}][angle],stack:sevenStack(a,b)};
  cancelAnimationFrame(frame);clearTimeout(refine);
  const current=()=>token===rev&&t.isConnected;
  frame=requestAnimationFrame(()=>{
   if(!current())return;
   t.width=400;t.height=252;
   window.drawRing(t,a.c,a.variant,{...pose,quick:true});
   refine=setTimeout(()=>{
    if(current())StudioDisplay.exportView(t,{cfg:a.c,v:a.variant},pose,{w:810,h:510,current}).catch(fail)
   },125)
  })
 }
 width.oninput=gap.oninput=update;
 buttons.forEach((btn,i)=>btn.onclick=()=>{angle=i;update()});
 $('sevenFit').onclick=()=>{
  if(!existing){slots.push({model:b,pkg:'essential'});switchRing(1)}
  else{if(sideIndex!==1)switchRing(1);placeRing(b);redraw();close()}
  if(guided)edShowStep(1)
 };
 update()
}
