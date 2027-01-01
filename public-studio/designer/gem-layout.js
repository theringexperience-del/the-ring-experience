// Positions use the same orbit and perspective as the ring renderer. The marker,
// hit area, numeric controls and exported setting share the same seat.
(()=>{
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const fixed=n=>Number(n.toFixed(2));

function open({model,head,index,part,show,title,I,modal,close,esc,commit,edit}){
 const $=id=>document.getElementById(id);
 const c={...model,gems:model.gems.map((g,i)=>i?{...g,side:window.gemSide(g,i)}:{...g,turn:model.turn??0})};
 const original=window.gemMounts(model,head);
 let selected=index,slots=[],drag,view,frame=0,detail,revision=0,closed=false;
 const pose={az:original[index]?.angle||0,elev:.15,roll:0,zoom:.92};
 const radians=Math.PI/180,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const motion=window.ringMotion();
 const controls=[['angle','Turn','°'],['offset','Around ring','°'],['shift','Across band',' mm']];
 const tab=(g,i)=>'<button data-gm="'+i+'"><i style="background:'+g.color+'"></i>'+window.RingSettings.position(c,i)+'</button>';
 show(title('Arrange stones')+
  '<div class="gmTabs" role="group" aria-label="Choose a stone">'+c.gems.map(tab).join('')+'</div>'+
  '<div id="gmStage"><canvas id="gmRing" aria-label="Drag a stone on the ring. Use sliders for fine adjustments."></canvas><span id="gmFocus"></span><button type="button" id="gmCentre" aria-label="Face selected stone">Centre view</button><button type="button" id="gmTurn" title="Drag to rotate or tap for 15°" aria-label="Rotate stone 15 degrees clockwise or drag to turn">'+I('reset')+'</button></div>'+
  '<div class="gmCount"><button id="gmAdd">'+I('plus')+'Add stone</button><button id="gmRemove">Remove stone</button></div>'+
  '<p id="gmHint">Drag a stone to move it. Drag the background to spin the ring.</p>'+
  '<div id="gmModes"><button id="gmSizeMode">Size &amp; setting</button><button id="gmPlaceMode">Position</button></div>'+
  '<div class="gmHead"><h3 id="gmName"></h3><button id="gmSwap" class="link">Switch sides</button><button id="gmReset" class="link">'+I('reset')+'Reset</button></div>'+
  '<div id="gmScale" class="gmLevels"><label>Stone size<input aria-label="Stone size" id="gmSize" type="range" step=".01"><output></output></label>'+
  '<label>Setting size<input aria-label="Setting size" id="gmMount" type="range" min="60" max="180" step="1"><output></output></label>'+
  '<select id="gmType" aria-label="Setting style"></select></div>'+
  '<div id="gmPosition" class="gmLevels">'+controls.map(([key,label],i)=>'<label>'+label+'<input id="gm'+key+'" type="range" aria-label="'+label+'" step="'+(i?.01:1)+'"><output></output></label>').join('')+'</div>'+
  '<p class="gmFine" id="gmFine" aria-live="polite"></p>'+
  '<div class="gmBottom"><button class="secondary" id="gmEdit">Apply &amp; edit stone</button><button class="primary" id="gmApply">Apply layout '+I('check')+'</button></div>','gemDialog');
 const settings=window.RingSettings;
 const stoneSize=$('gmSize'),mountSize=$('gmMount'),type=$('gmType');
 let fixedCamera,activeSize,ratio,changedSize=false,changedType=false;
 function mode(size){
  $('gmPosition').hidden=size;$('gmScale').hidden=!size;
  $('gmSizeMode').setAttribute('aria-pressed',size);
  $('gmPlaceMode').setAttribute('aria-pressed',!size)
 }
 $('gmSizeMode').onclick=()=>mode(true);
 $('gmPlaceMode').onclick=()=>mode(false);
 mode(!!part);
 const canvas=$('gmRing'),focus=$('gmFocus'),stage=$('gmStage'),grip=$('gmTurn');
 function projected(slot){
  const [x,y,z]=slot.position;
  const u=x*Math.cos(pose.az)-z*Math.sin(pose.az),v=x*Math.sin(pose.az)+z*Math.cos(pose.az);
  const depth=v*Math.cos(pose.elev)-y*Math.sin(pose.elev);
  const factor=view.scale/(1-depth/90);
  return [(view.dx+u*factor)/canvas.width*stage.clientWidth,
    (view.dy-(y*Math.cos(pose.elev)+v*Math.sin(pose.elev))*factor)/canvas.height*stage.clientHeight,
    factor*stage.clientWidth/canvas.width]
 }
 function focusStone(){
  fixedCamera=null;pose.az=window.gemMounts(c,head)[selected]?.angle||0;
  pose.elev=.15;queue()
 }
 $('gmCentre').onclick=focusStone;
 function marker(){
  if(!view||!slots[selected])return;
  const slot=slots[selected],[x,y,factor]=projected(slot);
  const hidden=Math.cos(slot.angle-pose.az)<.04;
  grip.hidden=focus.hidden=hidden;
  if(hidden)return;
  const size=clamp(8+2*Math.max(slot.span,slot.across)*factor,32,stage.clientHeight-6);
  Object.assign(focus.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});
  const r=Math.max(30,.40*size+7);
  grip.style.left=clamp(drag?.handleX??x+r,20,stage.clientWidth-20)+'px';
  grip.style.top=clamp(drag?.handleY??y-r,20,stage.clientHeight-20)+'px'
 }
 function sync(){
  slots=window.gemMounts(c,head);
  const g=c.gems[selected],s=slots[selected];
  const ranges={angle:[0,359],offset:[-180,180],shift:[-20,20]};
  const values={angle:s.degrees,offset:s.angle/radians,shift:s.track};
  for(const [key,,unit] of controls){
   const input=$('gm'+key),[lo,hi]=ranges[key],n=fixed(values[key]);
   input.min=fixed(lo);input.max=fixed(hi);input.value=n;
   input.nextElementSibling.textContent=n+unit;
   input.setAttribute('aria-valuetext',n+unit)
  }
  modal.querySelectorAll('[data-gm]').forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(selected===i));
   const label=window.RingSettings.position(c,i);
   if(b.lastChild.textContent!==label)b.lastChild.textContent=label
  });
  $('gmName').textContent=g.name+' · '+g.length+' × '+g.width+' mm';
  $('gmSwap').hidden=!selected;

  if(activeSize!==g){
   activeSize=g;ratio=g.length/g.width;
   stoneSize.min=Math.ceil(Math.max(1,ratio)*100-1e-7)/100;
   stoneSize.max=Math.floor((selected?8:18)*Math.min(1,ratio)*100+1e-7)/100;
   if(stoneSize.max<stoneSize.min)stoneSize.min=stoneSize.max;
   const types=selected?Object.entries(settings.mounts):settings.items.map(x=>[x.id,x.name]);
   type.replaceChildren(...types.map(([id,value])=>new Option(value,id)))
  }
  type.value=selected?settings.mountId(g,head,c):settings.option(c,head).id;
  stoneSize.value=g.length;stoneSize.nextElementSibling.textContent=g.length+' mm';
  mountSize.value=Math.round(100*(g.mountScale||1));mountSize.nextElementSibling.textContent=mountSize.value+'%';
  const risks=window.seatConcerns?.(c,head,slots)||[];
  $('gmFine').textContent=risks[0]||'Your jeweller will check the support and clearance of each setting.';
  $('gmFine').classList.toggle('gmRisk',!!risks.length);
  marker()
 }
 function paint(){
  frame=0;
  if(closed||!canvas.isConnected||!stage.clientWidth)return;
  const ratio=stage.clientHeight/stage.clientWidth;
  const width=motion.size,height=Math.max(1,Math.round(width*ratio));
  if(width!==canvas.width||height!==canvas.height){canvas.width=width;canvas.height=height}
  const started=performance.now();
  view=window.drawRing(canvas,c,head,{...pose,quick:true,camera:drag?.camera||fixedCamera});
  motion.sample(performance.now()-started);marker();
  if(drag)return;
  const token=revision,w=Math.min(1100,Math.round(stage.clientWidth*2)),h=Math.round(w*ratio);
  const current=()=>!closed&&canvas.isConnected&&revision===token&&!drag;
  detail=setTimeout(async()=>{
   if(!current())return;
   try{
    const rendered=await StudioDisplay.exportView(canvas,{cfg:c,v:head},{...pose,camera:fixedCamera},{w,h,current});
    if(rendered&&current()){view=rendered;marker()}
   }catch{/* The interactive preview is still usable. */}
  },135)
 }
 function queue(){
  clearTimeout(detail);revision++;sync();
  if(!frame)frame=requestAnimationFrame(paint)
 }
 function lockPositions(){
  // Keep every other seat stable and keep the original band cross-section.
  if(!c.shoulderSpan)c.shoulderSpan=window.bandFootprint(c,head);
  for(const [i,m] of slots.entries()){
   const g=c.gems[i];
   if(g.seatAngle!=null||g.photoSeat)continue;
   g.seatAngle=clamp(fixed(m.angle/radians),-180,180);
   g.seatWidth=clamp(fixed(m.track),-20,20);
   delete g.offset;delete g.shift;delete g.nest
  }
 }
 function scaleStone(e){
  lockPositions();changedSize=true;fixedCamera??=view?.camera;
  const g=c.gems[selected];
  if(e.target===stoneSize){
   g.length=+stoneSize.value;g.width=clamp(fixed(g.length/ratio),1,selected?8:18);
   delete g.depth;delete g.beforeRound
  }else g.mountScale=+mountSize.value/100;
  queue()
 }
 stoneSize.oninput=mountSize.oninput=scaleStone;
 type.onchange=()=>{
  lockPositions();changedType=true;
  if(selected)c.gems[selected].mount=type.value;
  else{
   const item=settings.find(type.value);
   head=item.v;
   if(item.id===String(head))delete c.setting;else c.setting=item.id
  }
  queue()
 };
 function place(angle,width){
  const g=c.gems[selected];
  delete g.photoSeat;delete g.offset;delete g.shift;
  g.seatAngle=fixed(wrap(angle)/radians);
  g.seatWidth=fixed(clamp(width,-20,20));
  // Follow the setting around the side before it goes out of view.
  const edge=wrap(angle-pose.az);
  if(Math.abs(edge)>.78)pose.az=angle-.78*Math.sign(edge)
 }
 function change(key,value){
  const g=c.gems[selected],s=slots[selected];
  if(key==='angle'){
   g.angle=value;g.turn=value===90?90:0;if(!selected)c.turn=g.turn
  }else if(key==='offset')place(value*radians,s.track);
  else place(s.angle,value)
 }
 for(const [key] of controls)$('gm'+key).oninput=e=>{change(key,+e.target.value);queue()};
 modal.querySelectorAll('[data-gm]').forEach(b=>b.onclick=()=>{selected=+b.dataset.gm;focusStone()});
 canvas.onpointerdown=e=>{
  if(!view||drag||e.button!==0)return;
  const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  let nearest=Infinity;
  slots.forEach((m,i)=>{
   if(Math.cos(m.angle-pose.az)<.04)return;
   const [u,v,factor]=projected(m),dist=Math.hypot(u-x,v-y);
   if(dist<nearest&&dist<=Math.max(21,Math.max(m.span,m.across)*factor+5)){
    selected=i;nearest=dist
   }
  });
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  if(!Number.isFinite(nearest)){
   drag={id:e.pointerId,orbit:true,x:e.clientX,y:e.clientY,az:pose.az,elev:pose.elev};
   return
  }
  const slot=slots[selected];
  drag={id:e.pointerId,camera:view.camera,x:e.clientX,y:e.clientY,slot};
  sync()
 };
 // Use the selected stone's projected centre as the pivot. A tap also
 // advances the angle for people who prefer not to drag a small control.
 let rotated=false;
 grip.onpointerdown=e=>{
  if(!view||drag||e.button!==0)return;
  rotated=false;
  grip.setPointerCapture(e.pointerId);
  const rect=canvas.getBoundingClientRect(),[x,y]=projected(slots[selected]);
  const dx=x+rect.left,dy=y+rect.top;
  drag={id:e.pointerId,camera:view.camera,x:e.clientX,y:e.clientY,slot:slots[selected],dx,dy,
   pivot:Math.atan2(e.clientY-dy,e.clientX-dx)}
 };
 const turnBy=degrees=>{change('angle',Math.round(degrees+360)%360);queue()};
 grip.onclick=e=>{if(!rotated||!e.detail)turnBy(slots[selected].degrees+15);rotated=false};
 grip.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();turnBy(slots[selected].degrees+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?15:1))
 };
 function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  const {x,y,slot:s}=drag;
  if(drag.orbit){
   fixedCamera=null;pose.az=wrap(drag.az-(e.clientX-x)*.012);
   pose.elev=clamp(drag.elev-(e.clientY-y)*.009,-.98,.98);
   queue();return
  }
  if(drag.pivot!==undefined){
   if(!rotated&&Math.hypot(e.clientX-x,e.clientY-y)<3)return;
   rotated=true;
   const {left,top}=canvas.getBoundingClientRect();
   drag.handleX=e.clientX-left;drag.handleY=e.clientY-top;
   const delta=Math.atan2(e.clientY-drag.dy,e.clientX-drag.dx)-drag.pivot;
   turnBy(s.degrees+delta*180/Math.PI);
   return
  }
  if(!drag.moved&&Math.hypot(e.clientX-x,e.clientY-y)<2)return;
  const m=slots[selected],[px,py,pixel]=projected(m);
  const dx=(e.clientX-x)/pixel,dy=(y-e.clientY)/pixel;
  if(!dx&&!dy)return;
  // Invert the perspective derivatives of the two surface tangents. The
  // circumferential tangent moves both axes when the camera is inclined.
  const angle=wrap(m.angle-pose.az),r=Math.hypot(m.position[0],m.position[2]);
  const ce=Math.cos(pose.elev),se=Math.sin(pose.elev),sn=Math.sin(angle);
  const u=(px/stage.clientWidth*canvas.width-view.dx)/view.scale/90;
  const v=(view.dy-py/stage.clientHeight*canvas.height)/view.scale/90;
  const a=Math.cos(angle)-sn*ce*u,b=-se*u,h=-sn*(se+ce*v),d=ce-se*v;
  const det=Math.max(.24,a*d-b*h);
  drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;
  place(m.angle+(dx*d-dy*b)/(det*r),m.track+(dy*a-dx*h)/det);
  queue()
 }
 canvas.onpointermove=grip.onpointermove=move;
 grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(e.pointerId!==drag?.id)return;
  if(e.type==='pointerup')move(e);
  drag=null;queue()
 };
 if(c.gems.length>2)$('gmSwap').textContent='Mirror sides';
 $('gmSwap').onclick=()=>{
  if(!selected)return;
  for(const g of c.gems.slice(1)){
   g.side=g.side==='left'?'right':'left';
   if(g.offset)g.offset*=-1;
   if(g.photoSeat)g.photoSeat=[-g.photoSeat[0],g.photoSeat[1]];
   if(g.seatAngle!=null)g.seatAngle*=-1
  }
  focusStone()
 };
 $('gmReset').onclick=()=>{
  const g=c.gems[selected];
  delete g.photoSeat;delete g.seatAngle;delete g.seatWidth;delete g.offset;delete g.shift;
  change('angle',0);focusStone()
 };
 // The layout is a draft. Pin existing seats before the automatic row
 // algorithm can reflow them when another gem is added or removed.
 let resized=false,promoted=false;
 function countButtons(){
  $('gmAdd').disabled=c.gems.length>=7;
  $('gmAdd').textContent=c.gems.length>=7?'7 of 7 stones':'+ Add stone';
  $('gmRemove').textContent=c.gems.length===1?'Remove last stone':'Remove stone'
 }
 function changeCount(add){
  if(drag||add&&c.gems.length>=7)return;
  if(!add&&c.gems.length===1){close();commit([],0);return}
  for(const [i,m] of slots.entries()){
   const g=c.gems[i];
   g.seatAngle=clamp(fixed(m.angle*180/Math.PI),-180,180);
   g.seatWidth=clamp(fixed(m.track),-20,20);
   delete g.offset;delete g.shift;delete g.photoSeat;delete g.nest;
   if(i)g.mount=window.RingSettings.mountId(g,head,c)
  }
  if(add){
   const left=c.gems.slice(1).filter(g=>g.side==='left').length;
   const side=left*2<=c.gems.length-1?'left':'right';
   const g={name:'Diamond',color:'#e8eef4',shape:'round',length:2.2,width:2.2,side};
   c.gems.push(g);selected=c.gems.length-1;
   // Start beside the selection while leaving room for its basket.
   const anchor=slots[0].angle;
   let fallback,score=-Infinity;
   for(let step=1;step<=180;step++){
    const deg=(anchor*180/Math.PI+(side==='left'?-step:step)+540)%360-180;
    const distance=Math.min(...slots.map(m=>{
     const d=deg*Math.PI/180-m.angle;
     return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))*m.ro-m.span
    }));
    if(distance>score){score=distance;fallback=deg}
    if(distance>=2.35)break
   }
   g.seatAngle=fixed(fallback);g.seatWidth=0
  }else{
   c.gems.splice(selected,1);
   if(!selected){
    const g=c.gems[0],kind=g.mount;
    head=kind==='claw'||kind==='six'?1:0;
    if(['bezel','claw'].includes(kind))delete c.setting;else c.setting=kind;
    c.turn=g.turn||0;delete g.side;delete g.mount;promoted=true
   }
   selected=Math.min(selected,c.gems.length-1)
  }
  resized=true;countButtons();
  const tabs=modal.querySelector('.gmTabs');tabs.innerHTML=c.gems.map(tab).join('');
  for(const b of tabs.children)b.onclick=()=>{selected=+b.dataset.gm;focusStone()};
  $('gmSwap').textContent=c.gems.length>2?'Mirror sides':'Switch sides';
  sync();focusStone()
 }
 $('gmAdd').onclick=()=>changeCount(true);
 $('gmRemove').onclick=()=>changeCount(false);
 countButtons();
 function save(next){
  if(drag)return;
  const changed=resized||changedSize||changedType||c.gems.some((g,i)=>
   ['angle','shift','offset','photoSeat','seatAngle','seatWidth'].some(k=>g[k]!==model.gems[i][k])||
   i&&g.side!==window.gemSide(model.gems[i],i));
  close();if(changed)commit(c.gems,head,c.setting,promoted||changedType,resized,c.shoulderSpan);
  if(next)edit(selected)
 }
 $('gmApply').onclick=()=>save(false);
 $('gmEdit').onclick=()=>save(true);
 const resize=new ResizeObserver(queue);resize.observe(stage);
 queue();
 return ()=>{closed=true;resize.disconnect();cancelAnimationFrame(frame);clearTimeout(detail)}
}
window.GemLayout={open};
})();
