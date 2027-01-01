// Shape Lab edits the same millimetre geometry used by the guide and planner.
// The source image, stroke hit map and undo snapshots never enter the model.
(()=>{
'use strict';
const $=key=>document.getElementById(key);
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const round=(n,d=2)=>+n.toFixed(d);
const liquids=['flow','melt','tide','pebble'];
const metals={silver:'Silver',yellow:'Yellow gold',rose:'Rose gold',white:'White gold',red:'Red gold'};
const attributes={width:['Width',1.2,30,.01],thickness:['Thickness',.9,8,.01],sweep:['Bend',-4,4,.01]};
const firstBend=model=>model.sweep??(model.style==='wave'?clamp(model.width*1.2,1.9,3.4):0);
const parameter=(cfg,k)=>k==='sweep'?firstBend(cfg):cfg[k];
function scaleBand(cfg,k,next){
 const [,lo,hi]=attributes[k],value=round(clamp(next,lo,hi));
 // Move explicit zone dimensions by the same amount as the base gauge.
 // Preserve null stations so they still follow the width on later edits.
 const out={...cfg,[k]:value};
 if(cfg.zones?.[k]){
  out.zones={...cfg.zones,[k]:cfg.zones[k].map(n=>n==null?null:round(clamp(n+value-cfg[k],lo,hi)))}
 }
 return out
}
function template(cfg,style){
 if(style===cfg.style)return cfg;
 const contours={...cfg.contours},previous={},next={...cfg,style};
 for(const k of ['outline','sweep','flare']){
  if(cfg[k]!=null)previous[k]=cfg[k];
  delete next[k];
  if(contours[style]?.[k]!=null)next[k]=contours[style][k]
 }
 if(Object.keys(previous).length)contours[cfg.style]=previous;
 delete contours[style];delete next.contours;
 if(Object.keys(contours).length)next.contours=contours;
 return next
}
function copyShoulder(model,reverse){
 const m={...model};
 if(m.outline){
  m.outline=m.outline.slice();
  for(let j=0;j<4;j++)m.outline[reverse?j:8-j]=m.outline[reverse?8-j:j]
 }
 if(m.zones){
  m.zones={...m.zones};
  for(const k of ['width','thickness']){
   const list=m.zones[k]=m.zones[k].slice();
   for(let j=1;j<4;j++)list[reverse?8-j:j]=list[reverse?j:8-j]
  }
 }
 if(m.sculpt){
  const rows={};
  for(const [key,row] of Object.entries(m.sculpt.rows)){
   const i=key&255;
   if(!i||i===128){rows[key]=row;continue}
   if(reverse?i>128:i<128)continue;
   rows[key]=row;rows[(key&~255)+(256-i)]=row.slice()
  }
  if(Object.keys(rows).length)m.sculpt={v:1,rows};else delete m.sculpt
 }
 return m
}
function photoDesign(a,current){
 if(!a?.detected)throw Error('No clear outline found. Try one ring against a plain, contrasting background.');
 const R=window.RingReference,info=R.suggestion(a),turn=info.turn;
 // A photo suggests proportions and colour only. Preserve the measured
 // finger diameter, thickness and purity. Never infer the type of a stone.
 const cfg={...current,metal:a.metal,width:round(clamp(a.width,1.2,30)),finish:a.finish,profile:a.profile,
  turn,style:info.style,bare:!info.count};
 for(const k of ['sweep','flare','outline','contours','zones','sculpt','twist','liquid','inlay','mounting','setting','match','ref','trace','engraving','shoulderSpan','nestCurve','widthCurve','nestGap'])delete cfg[k];
 if(info.outline)cfg.outline=info.outline;
 if(a.widthCurve)cfg.widthCurve=a.widthCurve.slice();
 if(a.wall?.length===8)cfg.zones={width:Array(8).fill(null),thickness:a.wall.map(f=>round(clamp(cfg.thickness*f,.9,8)))};
 if(a.curve)cfg.nestCurve=a.curve.slice();
 // Keep one neutral, unplaced editor slot for a bare reference. Adding
 // a stone later must not restore an old set of invisible accents.
 if(cfg.bare)cfg.gems=[{name:'Diamond',shape:'round',width:3,length:3,color:'#e8eef4'}];
 if(!cfg.bare){
  const detected=a.stones.slice(0,7);
  cfg.gems=detected.map((stone,i)=>{
   const g={...R.dimensions(a,i,current.gems?.length?current:{...current,gems:[{length:6}]},a.measured,stone.shape),name:'Custom stone',color:stone.color,
     shape:stone.shape,dome:!!stone.dome,turn:R.orientation(a,i)};
   if(i&&stone.nest)g.nest=true;
   if(i)g.side=stone.side||(i%2?'left':'right');
   if(Number.isFinite(stone.angle)&&Number.isFinite(a.bandAngle))
    g.angle=((Math.round((stone.angle-a.bandAngle)*180/Math.PI)%360)+360)%360;
   if(i&&Number.isFinite(stone.shift))g.shift=round(clamp(stone.shift,-4,4));
   if(stone.edge?.length===64&&stone.edge.every(n=>n>=.52&&n<=1.415))g.edge=stone.edge.slice();
   return g
  })
 }
 const variant=cfg.bare?0:a.variant||0;
 if(!cfg.bare&&a.setting)cfg.setting=a.setting;
 if(a.positioned&&!cfg.bare){
  // Invert the same perspective as the renderer at each crown. Height
  // depends on the local shank, so refine from the updated seats. A tight
  // cluster may sit inside the catalogue spacing. Keep its fit warning.
  const cos=Math.cos(a.tilt||0),sin=Math.sin(a.tilt||0);
  for(let pass=0;pass<6&&(cfg.gems.length>1||a.origin);pass++){
   const seats=window.gemMounts(cfg,variant),origin=seats[0].z+seats[0].crown;
   let settled=true;
   for(let j=a.origin?0:1;j<cfg.gems.length;j++){
    const m=seats[j],s=a.stones[j],g=cfg.gems[j];
    if(!Number.isFinite(s.along))continue;
    const z=m.position[2],scale=(90-z*cos+m.centre*sin)/(90-origin*cos);
    const angle=Math.asin(clamp(s.along*scale/(m.z+m.crown),-.99,.99));
    const centre=((origin*sin+(s.traceY??s.shift??0))*scale-z*sin)/cos;
    const residual=centre-m.centre+(g.photoSeat?.[1]||0);
    const next=[round(clamp(angle*m.ro,-24,24)),round(clamp(residual,-12,12))];
    if(!g.photoSeat||next[0]!==g.photoSeat[0]||next[1]!==g.photoSeat[1])settled=false;
    g.photoSeat=next
   }
   if(settled)break
  }
 }
 if(!window.collectionModel({c:cfg,variant}))throw Error('That outline was unclear. Try a closer, sharper view.');
 return {cfg,variant}
}
function contour(model){
 if(model.outline)return model.outline.slice();
 if(['twist','rope','double'].includes(model.style))return Array(9).fill(1);
 const base=window.bandSweep({...model,bare:true,zones:null,sculpt:null,widthCurve:null},0);
 return Array.from({length:9},(_,i)=>round(clamp(base.at((i-4)*Math.PI/8).breadth/model.width,.55,2.2)))
}
function open({model,head,show,title,close,commit,tool='form'}){
 const labels={form:'Form',sketch:'Draw & photo',inlay:'Inlay'};
 const chip=(key,name,group)=>'<button type="button" data-sl-'+group+'="'+key+'">'+name+'</button>';
 const group=(keys,group)=>keys.map(([key,name])=>chip(key,name,group)).join('');
 const controls=Object.entries(attributes).map(([k,[name,min,max,step]])=>{
  const limits=' min="'+min+'" max="'+max+'" step="'+step+'"';
  const field=k==='sweep'?'<output></output>':'<label class="slNumber"><input type="text" autocomplete="off" required data-measure="'+k+'" aria-label="'+name+' in millimetres" id="slMm-'+k+'" inputmode="decimal"'+limits+'>mm</label>';
  return '<div class="slTrack"><button type="button" data-sl-mode="'+k+'">'+name+'</button><input aria-label="'+name+'" id="sl-'+k+'" type="range"'+limits+'>'+field+'</div>'
 }).join('');
 const styleLabel=key=>key==='melt'?'Liquid':window.RingReference.styles[key];
 const choices=['classic','wave','twist','melt','flow','tide','pebble'].map(k=>[k,styleLabel(k)]);
 show(title('Shape lab')+
  '<div class="slTabs">'+group(Object.entries(labels),'tab')+'</div>'+
  '<div class="slBody"><div class="slHero"><div class="slStudio"><div class="slCaption"><span id="slStyle"></span><button type="button" id="slHome">Reset view</button></div>'+
   '<div id="slStage"><canvas tabindex="0" id="slRing" aria-label="Edit the ring directly. Arrows rotate, plus and minus adjust the selected dimension."></canvas><i id="slCursor" hidden></i></div>'+
   '<div class="slInfo"><span id="slDimensions"></span><span id="slMass"></span></div></div>'+
   '<p id="slHint"></p></div>'+
   '<div class="slControls"><div data-sl-panel="form"><div class="slModes">'+group([['rotate','Rotate'],['carve','Carve']],'mode')+'<button type="button" id="slMirror">Mirror cut</button></div>'+
    '<div id="slCarve" hidden><label>Cut depth<input id="slDepth" type="range" min=".05" max=".5" step=".05" value=".15"><output></output></label></div>'+
    controls+'<div class="slChoice">'+group(choices,'face')+'</div>'+
    '<label id="slFluid" class="slPower" hidden>Flow<input aria-label="Flow intensity" id="slCurrent" type="range" min="0" max="1.4" step=".05"><output></output></label>'+
    '<div id="slBraid" hidden><label class="slPower">Twist<input aria-label="Twist intensity" id="slTurns" type="range" min="1" max="4" step="1"><output></output></label><button class="link" id="slReverse">Reverse twist</button></div>'+
    '<div class="slCopy" id="slCopy" hidden><small>Copy edited shoulder</small><button class="link" id="slLeft">Left → right</button><button class="link" id="slRight">Right → left</button></div>'+
   '</div><div data-sl-panel="sketch" hidden>'+
    '<div class="slLine"><b>Draw the band outline</b><button id="slSymmetry">Mirror</button></div>'+
    '<canvas id="slPad" width="850" height="250" tabindex="0" aria-label="Draw the upper edge. Arrow keys select a point or adjust its height."></canvas>'+
    '<div class="slLine"><small>Left</small><small id="slScale">Crown</small><small>Right</small></div><button class="link" id="slStraight">Restore natural outline</button>'+
    '<div class="slPhoto"><button id="slPhoto" class="secondary">Use inspiration photo</button>'+
    '<p id="slStatus" role="status">Choose a clear photo of one ring. It stays on your device. Review the proposed shape and stones before applying.</p><button id="slBandOnly" class="link" hidden>Use band only</button></div>'+
   '</div><div data-sl-panel="inlay" hidden>'+
    '<h3>Second metal</h3><div class="slMetals">'+Object.entries(metals).map(([k,name])=>'<button data-sl-metal="'+k+'"><i></i>'+name+'</button>').join('')+'</div>'+
    '<div class="slChoice slBands">'+group([['stripe','Centre'],['twin','Twin'],['edge','Edge'],['wave','Wave']],'strip')+'</div>'+
    '<label class="slPower">Width<input id="slInlaySize" aria-label="Inlay width" type="range" min=".10" max=".65" step=".01"><output></output></label>'+
    '<button class="link" id="slRemoveInlay">Remove inlay</button><p>Colour preview only. Your jeweller confirms the channel, metal weights and extra cost.</p>'+
   '</div></div>'+
  '</div><div class="slFooter"><button id="slUndo" aria-label="Undo change" class="link">Undo</button><button class="link" id="slRedo" aria-label="Redo change">Redo</button><button id="slApply" class="primary">Apply to ring</button></div>','shapeLab');
 const box=$('slStage'),canvas=$('slRing'),pad=$('slPad'),cursor=$('slCursor'),modal=$('modal');
 const motion=window.ringMotion(420),home=()=>({az:.40,elev:.48,roll:-.02,zoom:1});
 let draft=structuredClone(model),variant=head,pose=home(),mode='width',mirror=false,active=tool;
 let revision=0,frame,detail,stopped=false,drag=null,sketch=null,pick=null,mesh={},orbit={},point=4;
 let photo=null,designs=[],step=-1,mirrorDraw=false,slider=null;
 const modelKey=()=>JSON.stringify([draft,variant]);
 const fields=[$('slMm-width'),$('slMm-thickness')];
 for(const el of fields)el.value=draft[el.dataset.measure];
 function record(){
  const key=modelKey();
  if(designs[step]?.key===key&&designs[step]?.photo===photo)return;
  designs.splice(++step);designs.push({key,cfg:structuredClone(draft),variant,photo});
  if(designs.length>32){designs.shift();step--}
  historyButtons()
 }
 function historyButtons(){$('slUndo').disabled=step===0;$('slRedo').disabled=step===designs.length-1}
 function undo(offset){
  const item=designs[step+offset];
  if(!item||drag||sketch)return;
  step+=offset;draft=structuredClone(item.cfg);variant=item.variant;
  if(photo!==item.photo){photo=item.photo;pose=photo?{...photo.angle,zoom:1}:home()}
  for(const el of fields){el.value=draft[el.dataset.measure];el.setCustomValidity('')}
  $('slBandOnly').hidden=true;
  $('slStatus').textContent='Photo and sketch suggestions can be edited before applying.';
  update();historyButtons()
 }
 function locate(map,x,y){
  if(!map)return null;
  const r=map.rect;
  return map.pick((x-r.left)*map.w/r.width,(y-r.top)*map.h/r.height)
 }
 function mapAt(view){
  return {pick:view.pick,rect:canvas.getBoundingClientRect(),w:canvas.width,h:canvas.height}
 }
 function queue(changed=true){
  if(changed){mesh={};orbit={}}
  revision++;clearTimeout(detail);
  if(!frame)frame=requestAnimationFrame(paint)
 }
 function paint(){
  frame=0;
  if(stopped||!box.clientWidth||!canvas.isConnected)return;
  const ratio=box.clientHeight/box.clientWidth,width=motion.size,height=Math.max(1,Math.round(width*ratio));
  const design={cfg:draft,v:variant},camera=drag?.stroke?drag.camera:null;
  // A quick raster includes the visibility map. An off-thread render
  // replaces it when a gesture settles, never during an active cut.
  const editing=drag||sketch||slider;
  if(!camera&&editing&&window.studioGPU?.draw(canvas,design,pose,mesh,box.clientWidth,ratio)){
   pick=null
  }else{
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   const start=performance.now();
   const view=window.drawRing(canvas,draft,variant,{...pose,quick:true,pick:!editing,camera,orbit:drag?.mode==='rotate'?orbit:null});
   motion.sample(performance.now()-start);
   if(!editing)pick={...mapAt(view),camera:view.camera}
  }
  if(editing)return;
  const token=revision,w=Math.min(1080,Math.max(540,Math.round(box.clientWidth*2))),h=Math.round(w*ratio);
  const current=()=>!stopped&&canvas.isConnected&&revision===token&&!drag&&!sketch&&!slider;
  detail=setTimeout(async()=>{
   if(!current())return;
   const p=window.ringMetal(draft,variant);
   $('slMass').textContent=p.ok?'Prepare ≈ '+p.total.toFixed(2)+' g':'Check size';
   try{
    const view=await window.StudioDisplay.exportView(canvas,{cfg:draft,v:variant},{...pose,pick:true},{w,h,current});
    if(view&&current())pick={...mapAt(view),camera:view.camera}
   }catch{/* The active canvas already has a usable local preview. */}
  },105)
 }
 function values(){
  for(const k of Object.keys(attributes)){
   const input=$('sl-'+k),value=round(parameter(draft,k));
   input.value=value;
   const mm=$('slMm-'+k);
   if(mm&&drag?.mode===k){mm.value=value;mm.setCustomValidity('')}
   else if(!mm)input.nextElementSibling.textContent=value+' mm';
   else if(mm!==document.activeElement&&!mm.validationMessage)mm.value=value
  }
  $('slDimensions').textContent=draft.width+' × '+draft.thickness+' mm · Ø '+draft.diameter;
  $('slStyle').textContent=styleLabel(draft.style)+' · '+metals[draft.metal];
  $('slDepth').nextElementSibling.textContent=+$('slDepth').value+' mm';
  $('slCurrent').value=draft.liquid??1;
  $('slCurrent').nextElementSibling.textContent=Math.round($('slCurrent').value*100)+'%';
  $('slTurns').value=Math.abs(draft.twist??2);
  $('slTurns').nextElementSibling.textContent=$('slTurns').value;
  $('slInlaySize').value=draft.inlay?.width??.27;
  $('slInlaySize').nextElementSibling.textContent=Math.round(+$('slInlaySize').value*100)+'%';
 }
 function sync(){
  for(const btn of modal.querySelectorAll('[data-sl-mode]'))btn.setAttribute('aria-pressed',String(btn.dataset.slMode===mode&&!(mode==='carve'&&mirror)));
  $('slMirror').setAttribute('aria-pressed',String(mirror&&mode==='carve'));
  $('slSymmetry').setAttribute('aria-pressed',String(mirrorDraw));
  $('slCarve').hidden=mode!=='carve';
  $('slFluid').hidden=!liquids.includes(draft.style);
  $('slBraid').hidden=draft.style!=='twist';
  $('slCopy').hidden=!(draft.zones||draft.sculpt||draft.outline);
  for(const btn of modal.querySelectorAll('[data-sl-face]'))btn.setAttribute('aria-pressed',String(btn.dataset.slFace===draft.style));
  for(const btn of modal.querySelectorAll('[data-sl-metal]')){
   btn.disabled=draft.metal===btn.dataset.slMetal;
   btn.setAttribute('aria-pressed',String(!btn.disabled&&btn.dataset.slMetal===draft.inlay?.metal))
  }
  for(const btn of modal.querySelectorAll('[data-sl-strip]'))btn.setAttribute('aria-pressed',String(btn.dataset.slStrip===draft.inlay?.pattern));
  $('slRemoveInlay').disabled=!draft.inlay;
  $('slInlaySize').disabled=!draft.inlay;
  const hints={rotate:'Drag to turn the ring.',width:'Drag the band right to widen it or left to narrow it.',thickness:'Drag up on the band to thicken it or down to thin it.',
   sweep:'Drag the band up or down to curve the shoulders.',carve:mirror?'Brush across metal to carve both shoulders.':'Brush over the metal to carve a groove.'};
  $('slHint').textContent=active==='form'?hints[mode]+(mode==='rotate'?'':' Drag outside to turn.'):active==='sketch'?'Draw the upper edge below. Drag the ring to turn it.':'Drag the ring to inspect the inlay.';
 }
 function update(save=false){
  if(save)record();
  if(active==='sketch')drawContour();
  values();sync();queue()
 }
 function tabs(key){
  active=key;
  for(const b of modal.querySelectorAll('[data-sl-tab]'))b.setAttribute('aria-pressed',String(key===b.dataset.slTab));
  for(const panel of modal.querySelectorAll('[data-sl-panel]'))panel.hidden=panel.dataset.slPanel!==key;
  modal.scrollTop=0;modal.querySelector('.slControls').scrollTop=0;
  update()
 }
 function move(e){
  const d=drag;
  if(!d||e.pointerId!==d.id)return;
  const x=e.clientX,y=e.clientY,du=x-d.x,dv=y-d.y;
  if(d.mode==='rotate'){
   pose.az=d.az-du*.012;pose.elev=clamp(d.elev+dv*.012,-1.53,1.53);
   queue(false);return
  }
  if(d.stroke){
   const n=clamp(Math.ceil(Math.hypot(du,dv)/1.8),1,450);
   for(let i=1;i<=n;i++){
    const hit=locate(d.pick,d.x+du*i/n,d.y+dv*i/n);
    if(hit)d.stroke.dab(hit)
   }
   d.x=x;d.y=y
  }else{
   const delta=d.mode==='width'?du*.05:-dv*(d.mode==='sweep'?.035:.018);
   draft=scaleBand(d.from,d.mode,parameter(d.from,d.mode)+delta)
  }
  const r=canvas.getBoundingClientRect();
  cursor.style.left=(x-r.left)+'px';cursor.style.top=(y-r.top)+'px';cursor.hidden=false;
  values();queue()
 }
 function finish(e){
  if(!drag||e&&drag.id!==e.pointerId)return;
  drag.stroke?.finish();
  if(drag.mode!=='rotate')record();
  cursor.hidden=true;drag=null;sync();queue()
 }
 canvas.onpointerdown=e=>{
  if(drag||sketch||slider||e.button)return;
  e.preventDefault();
  if(!pick&&frame){cancelAnimationFrame(frame);paint()}
  if(pick)pick.rect=canvas.getBoundingClientRect();
  const hit=locate(pick,e.clientX,e.clientY);
  const action=active==='form'&&hit?mode:'rotate';
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,az:pose.az,elev:pose.elev,mode:action,from:draft};
  if(action==='carve'){
   drag.pick=pick;drag.camera=pick.camera;
   drag.stroke=window.Sculpt.begin(draft,variant,{mode:'remove',axis:'thickness',depth:+$('slDepth').value,radius:1.3,mirror});
   move(e)
  }
 };
 canvas.onpointermove=move;
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=finish;
 canvas.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')pose.az+=e.key==='ArrowLeft'?.15:-.15;
  else if(e.key==='ArrowUp'||e.key==='ArrowDown')pose.elev=clamp(pose.elev+(e.key==='ArrowUp'?-.12:.12),-1.53,1.53);
  else if((e.key==='+'||e.key==='-')&&active==='form'&&Object.hasOwn(attributes,mode)){
   draft=scaleBand(draft,mode,parameter(draft,mode)+(e.key==='+'?.1:-.1));update(true)
  }else return;
  e.preventDefault();queue(false)
 };
 $('slHome').onclick=()=>{pose=home();queue(false)};
 $('slUndo').onclick=()=>undo(-1);$('slRedo').onclick=()=>undo(1);
 for(const b of modal.querySelectorAll('[data-sl-tab]'))b.onclick=()=>tabs(b.dataset.slTab);
 for(const b of modal.querySelectorAll('[data-sl-mode]'))b.onclick=()=>{mode=b.dataset.slMode;if(mode==='carve')mirror=false;sync()};
 $('slMirror').onclick=()=>{mirror=mode!=='carve'||!mirror;mode='carve';sync()};
 $('slLeft').onclick=()=>{draft=copyShoulder(draft,false);update(true)};
 $('slRight').onclick=()=>{draft=copyShoulder(draft,true);update(true)};
 $('slSymmetry').onclick=()=>{mirrorDraw=!mirrorDraw;sync()};
 for(const b of modal.querySelectorAll('[data-sl-face]'))b.onclick=()=>{
  draft=template(draft,b.dataset.slFace);
  if(draft.style==='wave')mode='sweep';
  else mode='rotate';
  update(true)
 };
 for(const k of Object.keys(attributes)){
  const el=$('sl-'+k);
  el.oninput=()=>{
   mode=k;draft=scaleBand(slider?.control===el?slider.from:draft,k,+el.value);
   const mm=$('slMm-'+k);
   if(mm){mm.setCustomValidity('');mm.value=draft[k]}
   update()
  };
  el.onchange=record
 }
 for(const el of fields){
  const k=el.dataset.measure;
  let from;
  el.onfocus=()=>{from=draft;mode=k;sync();el.select()};
  el.onblur=()=>{from=null};
  el.oninput=()=>{
   const n=window.RingDecimal.read(el);
   if(n===null){
    if(from){draft=from;values();queue()}
    $('slHint').textContent=attributes[k][0]+' · '+el.validationMessage;return
   }
   draft=scaleBand(from||draft,k,n);update()
  };
  el.onchange=()=>{if(el.validity.valid)record()};
  el.onkeydown=e=>{if(e.key==='Enter'){if(el.reportValidity())el.blur();e.preventDefault()}}
 }
 // Range gestures use the same coalesced frames as direct manipulation.
 const endSlider=()=>{if(slider){slider=null;queue(false)}};
 for(const control of modal.querySelectorAll('.slControls input[type=range]')){
  if(control.id==='slDepth')continue;
  control.onpointerdown=e=>{if(!e.button)slider={control,from:draft}};
  control.onlostpointercapture=control.onblur=endSlider
 }
 window.addEventListener('pointerup',endSlider,true);
 window.addEventListener('pointercancel',endSlider,true);
 $('slDepth').oninput=values;
 $('slCurrent').oninput=e=>{draft.liquid=+e.target.value;values();queue()};
 $('slTurns').oninput=e=>{draft.twist=+e.target.value*Math.sign(draft.twist??2);values();queue()};
 $('slReverse').onclick=()=>{draft.twist=-(draft.twist??2);update(true)};
 $('slCurrent').onchange=$('slTurns').onchange=record;
 function trim(options){
  draft.inlay={metal:draft.metal==='silver'?'yellow':'silver',pattern:'stripe',width:.27,...draft.inlay,...options};
 }
 for(const b of modal.querySelectorAll('[data-sl-metal]'))b.onclick=()=>{trim({metal:b.dataset.slMetal});update(true)};
 for(const b of modal.querySelectorAll('[data-sl-strip]'))b.onclick=()=>{trim({pattern:b.dataset.slStrip});update(true)};
 $('slRemoveInlay').onclick=()=>{delete draft.inlay;update(true)};
 $('slInlaySize').oninput=e=>{trim({width:+e.target.value});values();queue()};
 $('slInlaySize').onchange=record;
 function drawContour(){
  const ctx=pad.getContext('2d'),values=contour(draft),w=pad.width,h=pad.height;
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle='#dfd5c6';ctx.lineWidth=1;
  const x=i=>24+i*(w-48)/8,y=i=>h/2-values[i]*48;
  for(let i=0;i<9;i++){ctx.beginPath();ctx.moveTo(x(i),4);ctx.lineTo(x(i),h-4);ctx.stroke()}
  const gradient=ctx.createLinearGradient(0,0,0,h);
  ['#c5a072','#fcf1df','#c09969','#efd4b1','#d8af7a'].forEach((v,i)=>gradient.addColorStop(i/4,v));
  // Preview the same cubic interpolation used by the band sweep.
  const tangent=i=>(y(Math.min(i+1,8))-y(Math.max(0,i-1)))/6;
  const dx=(x(1)-x(0))/3;
  ctx.beginPath();ctx.moveTo(x(0),y(0));
  for(let j=0;j<8;j++)ctx.bezierCurveTo(x(j)+dx,y(j)+tangent(j),x(j+1)-dx,y(j+1)-tangent(j+1),x(j+1),y(j+1));
  ctx.lineTo(x(8),h-y(8));
  for(let j=8;j>0;j--)ctx.bezierCurveTo(x(j)-dx,h-y(j)+tangent(j),x(j-1)+dx,h-y(j-1)-tangent(j-1),x(j-1),h-y(j-1));
  $('slScale').textContent=(point===4?'Crown':'Point '+(point+1))+' · '+Math.round(values[point]*100)+'%';
  ctx.closePath();ctx.fillStyle=gradient;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#a27b4b';ctx.stroke();
  for(let i=0;i<9;i++){
   ctx.beginPath();ctx.arc(x(i),y(i),i===point?11:8,0,2*Math.PI);ctx.fillStyle=i===point?'#513524':'white';ctx.fill();ctx.stroke()
  }
 }
 function mark(x,value){
  if(!draft.outline)draft.outline=contour(draft);
  delete draft.flare;point=x;
  draft.outline[x]=round(clamp(value,.55,2.2));
  if(mirrorDraw)draft.outline[8-x]=draft.outline[x]
 }
 function draw(e){
  const d=sketch;
  if(!d||d.id!==e.pointerId)return;
  const r=pad.getBoundingClientRect();
  const x=clamp(Math.round(((e.clientX-r.left)*850/r.width-24)*8/802),0,8),y=(125-(e.clientY-r.top)*250/r.height)/48;
  if(d.x!=null&&x!==d.x){
   const step=Math.sign(x-d.x);
   for(let i=d.x+step;i!==x;i+=step)mark(i,d.y+(y-d.y)*(i-d.x)/(x-d.x))
  }
  mark(x,y);d.x=x;d.y=y;drawContour();queue()
 }
 pad.onpointerdown=e=>{
  if(sketch||drag||slider||e.button)return;
  pad.setPointerCapture(e.pointerId);sketch={id:e.pointerId};draw(e)
 };
 pad.onpointermove=draw;
 pad.onpointercancel=pad.onpointerup=pad.onlostpointercapture=e=>{
  if(!sketch||e.pointerId!==sketch.id)return;
  sketch=null;update(true)
 };
 pad.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')point=clamp(point+(e.key==='ArrowLeft'?-1:1),0,8);
  else mark(point,contour(draft)[point]+(e.key==='ArrowUp'?.05:-.05));
  update(true)
 };
 $('slStraight').onclick=()=>{delete draft.outline;delete draft.widthCurve;delete draft.flare;update(true)};
 $('slPhoto').onclick=()=>{
  window.RingPhoto.pick({model:draft,commit:(cfg,head,cutout,angle)=>{
   if(stopped)return;
   draft=cfg;variant=head;photo={cutout,angle};pose={...angle,zoom:1};
   $('slBandOnly').hidden=draft.bare;
   $('slBandOnly').textContent='Use band only';
   for(const el of fields){el.value=draft[el.dataset.measure];el.setCustomValidity('')}
   update(true);
   $('slStatus').textContent='Photo applied to the preview. Check measurements before saving.'
  }})
 };
 $('slBandOnly').onclick=()=>{
  draft={...draft,bare:!draft.bare};
  $('slBandOnly').textContent=draft.bare?'Restore stones':'Use band only';
  $('slStatus').textContent=draft.bare?'Using the band without stones.':'Suggested stones restored. Check their dimensions and colour.';
  update(true)
 };
 $('slApply').onclick=()=>{
  finish();
  const invalid=fields.find(el=>!el.validity.valid);
  if(invalid){tabs('form');invalid.focus();invalid.reportValidity();return}
  if(!window.collectionModel({c:draft,variant})){
   $('slHint').textContent='Please check the dimensions or undo the last change.';return
  }
  commit(draft,draft.bare?0:variant,photo);close()
 };
 const observer=window.ResizeObserver?new ResizeObserver(()=>{finish();queue(false)}):null;
 observer?.observe(box);
 record();tabs(tool);
 return ()=>{
  stopped=true;observer?.disconnect();cancelAnimationFrame(frame);clearTimeout(detail);
  window.removeEventListener('pointerup',endSlider,true);
  window.removeEventListener('pointercancel',endSlider,true)
 }
}
window.ShapeLab={open,scaleBand,template,copyShoulder,photoDesign};
})();
