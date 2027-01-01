// Direct edits on the band. A stroke uses a frozen copy of the visible
// surface, so a growing ridge cannot move the tool onto the far shoulder.
(()=>{
'use strict';
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
const fixed=n=>String(+n.toFixed(2));
const icons={
 add:'M5 12h14M12 5v14',
 remove:'M5 12h14',
 smooth:'M2 15c5-16 15 8 20-6M4 6h5M15 18h5',
 mirror:'M12 2v20M8 6 2 17h6ZM16 6l6 11h-6Z',
 restore:'M7 20l-5-5 11-12 8 7-9 10H7Zm0-10 8 7m-3 3h10',
 thickness:'M3 18v-4a9 9 0 0 1 18 0v4H3Zm9-1V8m-3 3 3-3 3 3',
 width:'M3 6h18M3 18h18M3 12h18M6 9l-3 3 3 3m12-6 3 3-3 3',
 before:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM12 2v20',
};
const views=[[.52,.65],[0,.04],[0,Math.PI/2],[Math.PI,.38]];
const label={add:'Add',remove:'Remove',smooth:'Smooth',restore:'Restore',rotate:'Rotate'};
function open({model,head,show,close,closeBtn,I,commit,pose}){
 const $=id=>document.getElementById(id);
 const icon=k=>icons[k]?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>':I(k);
 const button=(id,title,k)=>'<button type="button" id="'+id+'" title="'+title+'" aria-label="'+title+'">'+icon(k)+'</button>';
 const range=(id,name,lo,hi,step,value)=>'<label class="scRange" for="'+id+'"><span>'+name+'<output id="'+id+'Label" for="'+id+'"></output></span><input type="range" id="'+id+'" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+value+'"></label>';
 const silver=model.metal==='silver';
 const base={...model};delete base.sculpt;
 const draft={...model};
 const calc=(c,quick=false)=>{
  const volume=window.silverPlan(silver?c:{...c,metal:'silver',mounting:0},head,{quick});
  return window.ringMetal?window.ringMetal(c,head,volume):volume
 };
 const start=calc(base);
 const tools=Object.keys(label).map(k=>'<button type="button" data-brush="'+k+'">'+icon(k)+label[k]+'</button>').join('');
 const directions=['Angle','Top','Side','Palm'].map((t,i)=>'<button type="button" data-scview="'+i+'">'+t+'</button>').join('');
 show('<div class="scTitle"><h2>Sculpt in 3D</h2><div class="scHistory">'+
  button('brushUndo','Undo stroke','undo')+button('brushRedo','Redo stroke','redo')+closeBtn+'</div></div>'+
  '<div class="scBody"><section class="scStage" aria-label="Sculpting area">'+
   '<div class="scTools"><button id="brushBefore" aria-pressed="false">'+icon('before')+'Before</button>'+
   '<button id="brushChanges" title="Show added and removed metal" aria-pressed="false"><i aria-hidden="true"></i>Show edits</button>'+
   '<div class="scZoom">'+button('brushMinus','Zoom out','minus')+'<button id="brushFit" aria-label="Fit ring" title="Fit ring">1×</button>'+button('brushPlus','Zoom in','plus')+'</div></div>'+
   '<div class="scViewport" id="brushViewport"><canvas id="sculptCanvas" aria-label="Drag over the band to sculpt. Arrow keys rotate. Press Enter to sculpt at the centre of the nearest visible band." tabindex="0"></canvas>'+
   '<div class="scCursor" id="brushCursor" hidden></div></div>'+
   '<div class="scViews" role="group" aria-label="View">'+directions+'</div>'+
  '</section><section class="scControls" aria-label="Brush settings">'+
   '<div class="scMass" aria-live="polite" aria-atomic="true"><div><small>'+(silver||window.alloyPlan?'Band weight':'925 equivalent')+'</small><strong id="brushMass"></strong><span id="brushDelta"></span></div>'+
    '<div><small>'+(silver?'Prepare 925 silver':window.alloyPlan?'Prepare '+model.karat+'K gold':'925 stock estimate')+'</small><strong id="brushTotal"></strong><span id="brushNote"></span></div></div>'+
   '<div class="scModes" role="group" aria-label="Tool">'+tools+'</div>'+
   '<p class="scHelp" id="brushHelp"></p>'+
   '<div class="scAxes" role="group" aria-label="Where to shape"><button data-axis="thickness">'+icon('thickness')+'Surface</button><button data-axis="width">'+icon('width')+'Edge</button><button id="brushMirror" aria-pressed="false" title="Mirror each stroke on the opposite shoulder">'+icon('mirror')+'Mirror</button></div>'+
   '<div class="scSliders">'+range('brushSize','Brush size',1.4,9,.2,3.6)+range('brushDepth','Per stroke',.05,.5,.05,.15)+'</div>'+
   '<div class="scFixed">'+icon('lock')+'<span>Inside Ø '+String(+model.diameter.toFixed(3))+' mm · Stones protected</span></div>'+
  '</section></div>'+
  '<div class="scFooter"><button id="brushReset" class="link">'+icon('reset')+'Clear strokes</button><div><button class="secondary" data-do="close">Cancel</button><button class="primary" id="brushApply">Apply shape '+icon('check')+'</button></div></div>','sculptDialog');
 const canvas=$('sculptCanvas'),box=$('brushViewport'),cursor=$('brushCursor'),dialog=$('modal');
 const size=$('brushSize'),depth=$('brushDepth');
 const history=[draft.sculpt??null],pointers=new Map();
 let version=0,mirror=false,strokeDepth=depth.value,blendStrength=.3;
 let position=0,mode='add',axis='thickness',before=false,changes=false,drag=null,pinch=null;
 let [az,elev]=views[0],roll=0,zoom=1,panX=0,panY=0,activeView=0;
 const minZoom=.65;
 if(pose){az=pose.az;elev=pose.elev;roll=pose.roll||0;zoom=clamp(pose.zoom||1,minZoom,4);activeView=-1}
 let shown=null,camera,frame=0,fallback=0,detail=0,closed=false,flash=0;
 const motion=window.ringMotion();
 let lastMass=start,dirty=true,measuring=false,countedAt=0,preview=false;
 const has=()=>window.Sculpt.has(draft);
 const amending=()=>drag?.type==='paint';
 const applySculpt=s=>{if(s)draft.sculpt=s;else delete draft.sculpt;dirty=true};
 function weight(quick){
  const p=before?start:calc(draft,quick);
  if(!before)lastMass=p;
  if(!p.ok){
   $('brushMass').textContent='—';$('brushTotal').textContent='—';$('brushDelta').textContent='Check dimensions';
   $('brushApply').disabled=true;return
  }
  $('brushApply').disabled=false;
  const d=p.band-start.band,abs=Math.abs(d);
  $('brushMass').textContent=p.band.toFixed(3)+' g';
  $('brushDelta').textContent=abs<.0000001?'Band only':abs<.0005?(d>0?'Added':'Cut')+' <0.001 g':(d>0?'+':'−')+abs.toFixed(3)+' g';
  $('brushDelta').dataset.change=abs<.0000001?'same':d>0?'gain':'loss';
  $('brushTotal').textContent='≈ '+p.total.toFixed(2)+' g';
  $('brushNote').textContent=p.needsMounting?'Setting separate':p.mounting?'With setting':'Incl. '+fixed(p.allowance)+'% extra';
 }
 function message(){
  if(before)return 'Showing original. Tap Before to return.';
  if(changes)return 'Teal shows added metal. Orange shows cuts.';
  if(mode==='rotate')return 'Drag to rotate. Pinch to zoom and pan.';
  if(mode==='restore')return 'Brush over an edit to restore the original shape.';
  if(mode==='smooth')return axis==='width'?'Brush along an edited edge to soften bumps.':'Brush over raised or cut areas to blend them.';
  if(mirror)return 'Each stroke also shapes the opposite shoulder.';
  return axis==='width'?(mode==='add'?'Drag along the edge you want to widen.':'Drag along the edge you want to narrow.'):
   'Drag on metal to '+(mode==='add'?'add':'remove')+'. Drag outside to rotate.'
 }
 function hint(text){
  clearTimeout(flash);$('brushHelp').textContent=text||message();
  if(text)flash=setTimeout(()=>{if(!closed)$('brushHelp').textContent=message()},2300)
 }
 function sync(){
  $('brushUndo').disabled=!position;
  $('brushRedo').disabled=position>=history.length-1;
  $('brushReset').disabled=!has();
  $('brushBefore').disabled=!has();
  $('brushBefore').setAttribute('aria-pressed',String(before));
  $('brushChanges').setAttribute('aria-pressed',String(changes&&!before));
  for(const b of dialog.querySelectorAll('[data-brush]'))b.setAttribute('aria-pressed',String(b.dataset.brush===mode));
  for(const b of dialog.querySelectorAll('[data-axis]')){
   b.setAttribute('aria-pressed',String(axis===b.dataset.axis&&mode!=='restore'));
   b.disabled=mode==='restore'||mode==='rotate'
  }
  $('brushMirror').disabled=mode==='rotate';
  $('brushMirror').setAttribute('aria-pressed',String(mirror));
  depth.disabled=mode==='restore'||mode==='rotate';size.disabled=mode==='rotate';
  depth.previousElementSibling.firstChild.nodeValue=mode==='smooth'?'Strength':'Per stroke';
  depth.oninput();
  dialog.dataset.tool=mode;
  hint()
 }
 function record(){
  history.splice(position+1);
  history.push(draft.sculpt??null);
  if(history.length>41)history.shift();
  position=history.length-1;
 }
 function undo(step){
  if(drag||pinch||position+step<0||position+step>=history.length)return;
  position+=step;applySculpt(history[position]);before=false;
  sync();draw()
 }
 function paint(quick=false){
  cancelAnimationFrame(frame);frame=0;clearTimeout(fallback);
  if(closed||!canvas.isConnected||!dialog.open)return;
  const w=box.clientWidth,h=box.clientHeight;
  if(!w||!h)return;
  const now=performance.now();
  const factor=quick?Math.min(1.15,motion.size/Math.max(w,h)):Math.min(2.8,Math.max(1.4,devicePixelRatio)*Math.sqrt(zoom),1024/Math.max(w,h));
  const width=Math.round(w*factor),height=Math.round(h*factor);
  const config=before?base:draft;
  const pose={az,elev,roll,quick,changes:changes&&!before,pick:!drag,camera};
  if(!quick&&window.StudioDisplay?.exportView){
   // The sketch remains interactive while the worker returns both the
   // final image and its matching pixel-to-surface map. Invalidate on
   // pointer-down, camera change, editor close and every interim stroke.
   const token=version;
   const current=()=>token===version&&canvas.isConnected&&!closed&&!drag&&!pinch;
   StudioDisplay.exportView(canvas,{cfg:config,v:head},pose,{w:width,h:height,current})
    .then(view=>{
     if(!view||!current())return;
     camera=view.camera;shown={view,width,height}
    }).catch(()=>{if(current())hint('Using the fast preview. Rotate to refresh.')});
  }else{
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   const orbit=drag?.type==='rotate'?drag:null;
   const view=window.drawRing(canvas,config,head,{...pose,orbit});
   camera=view.camera;
   if(!drag)shown={view,width,height};
   else if(orbit)shown=null
  }
  // The brush keeps its original hit map throughout a stroke. Let the
  // weight readout trail fast stylus movement, then recheck on release.
  if((dirty&&(!amending()||now-countedAt>=100))||(measuring&&!quick)){
   weight(quick);countedAt=now;measuring=quick;dirty=false
  }
  if(quick){
   motion.sample(performance.now()-now);
   if(!drag&&!pinch)settle()
  }
 }
 function settle(){
  clearTimeout(detail);
  detail=setTimeout(()=>{if(!drag&&!pinch&&!closed)draw(false)},140)
 }
 function draw(quick=true){
  // Keep the next scheduled frame even on high-rate stylus input. A timer
  // keeps mobile WebKit updating when animation frames are throttled.
  version++;clearTimeout(detail);preview=quick;
  if(frame)return;
  const flush=()=>paint(preview);
  frame=requestAnimationFrame(flush);
  fallback=setTimeout(flush,quick?48:110)
 }
 function prepare(){
  if(frame||!shown){
   cancelAnimationFrame(frame);clearTimeout(detail);
   paint(true)
  }
 }
 function transform(){
  const ex=box.clientWidth*Math.max(0,zoom-1)/2,ey=box.clientHeight*Math.max(0,zoom-1)/2;
  panX=clamp(panX,-ex,ex);panY=clamp(panY,-ey,ey);
  canvas.style.transform='translate('+panX+'px,'+panY+'px) scale('+zoom+')';
  $('brushFit').textContent=fixed(Math.round(zoom*10)/10)+'×';
  $('brushMinus').disabled=zoom<=minZoom;
  $('brushPlus').disabled=zoom>=4
 }
 function scaleTo(next,x=0,y=0){
  if(drag||pinch)return;
  next=clamp(next,minZoom,4);
  panX=x+(panX-x)*next/zoom;panY=y+(panY-y)*next/zoom;
  zoom=next;transform();
  // CSS already follows the pointer. Redraw the sharp image only once the
  // wheel settles, unless a pose change also needs a fresh projection.
  if(camera)settle();else draw()
 }
 function poseButtons(){
  for(const b of dialog.querySelectorAll('[data-scview]'))b.setAttribute('aria-pressed',String(Number(b.dataset.scview)===activeView))
 }
 function setPose(i){
  if(drag||pinch)return;
  [az,elev]=views[i];roll=0;activeView=i;camera=null;poseButtons();scaleTo(1)
 }
 function spin(x,y){
  az+=x;elev=clamp(elev+y,-Math.PI/2,Math.PI/2);
  if(activeView!==-1){activeView=-1;poseButtons()}
  camera=null;draw()
 }
 function locate(pick,x,y,rect){
  if(!pick?.view.pick||!rect.width||!rect.height)return null;
  const i=Math.floor((x-rect.left)*pick.width/rect.width),j=Math.floor((y-rect.top)*pick.height/rect.height);
  return i>=0&&i<pick.width&&j>=0&&j<pick.height?pick.view.pick(i,j):null
 }
 function pointer(x,y,hit,pick,rect){
  if(before||mode==='rotate'||!hit||!pick){cursor.hidden=true;return}
  const windowBox=box.getBoundingClientRect();
  const dia=Math.max(8,+size.value*hit.scale*rect.width/pick.width);
  cursor.style.cssText='width:'+dia+'px;height:'+dia+'px;left:'+(x-windowBox.left)+'px;top:'+(y-windowBox.top)+'px';
  cursor.hidden=false
 }
 function begin(hit,pick,rect,x,y){
  const saved=draft.sculpt;
  const stroke=window.Sculpt.begin(draft,head,{mode,mirror,axis:mode==='restore'?'both':axis,radius:+size.value/2,depth:+depth.value});
  drag={type:'paint',pick,rect,x,y,stroke,saved};
  if(stroke.dab(hit)){dirty=true;draw()}
  pointer(x,y,hit,pick,rect)
 }
 function strokeTo(x,y){
  const d=drag;
  // Always sample the travelled line, even if the browser coalesced pointer
  // events. Each sample is checked against visible metal, including gaps.
  const n=Math.min(600,Math.ceil(Math.hypot(x-d.x,y-d.y)/1.7));
  if(!n)return;
  let changed=false,hit;
  for(let i=1;i<=n;i++){
   hit=locate(d.pick,d.x+(x-d.x)*i/n,d.y+(y-d.y)*i/n,d.rect);
   if(hit&&d.stroke.dab(hit))changed=true
  }
  pointer(x,y,hit,d.pick,d.rect);
  d.x=x;d.y=y;
  if(changed){dirty=true;draw()}
 }
 function finish(cancel=false){
  if(!drag)return;
  const d=drag;drag=null;cursor.hidden=true;
  if(d.type==='paint'){
   const edited=d.stroke.finish();
   if(cancel||!edited)applySculpt(d.saved);
   else{record();dirty=true}
   sync();
   if(!cancel&&!edited)hint(mode==='smooth'?'No brush marks here to smooth.':mode==='restore'?'No brush changes here.':'At the limit. Try a different spot.')
  }else if(!cancel&&!d.moved&&mode!=='rotate'&&!before)hint('Start on the band. Zoom in for finer control.');
  // Refresh the surface now so consecutive strokes can start immediately.
  // Full-resolution shading follows when the user pauses.
  draw()
 }
 function two(){
  const [a,b]=pointers.values(),rect=box.getBoundingClientRect();
  return {x:(a.x+b.x)/2-rect.left-rect.width/2,y:(a.y+b.y)/2-rect.top-rect.height/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2||pinch)return;
  hint();
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  const x=e.clientX,y=e.clientY;
  pointers.set(e.pointerId,{x,y});
  if(pointers.size===2){
   finish(true);pinch={...two(),zoom,panX,panY};cursor.hidden=true;return
  }
  version++;clearTimeout(detail);
  if(mode!=='rotate'&&!before)prepare();
  const rect=canvas.getBoundingClientRect(),hit=locate(shown,x,y,rect);
  if(hit&&mode!=='rotate'&&!before)begin(hit,shown,rect,x,y);
  else drag={type:'rotate',x,y,az,elev,moved:false}
 };
 canvas.onpointermove=e=>{
  const x=e.clientX,y=e.clientY;
  if(!pointers.has(e.pointerId)){
   if(!drag&&!pinch&&e.pointerType==='mouse'){
    const rect=canvas.getBoundingClientRect();
    pointer(x,y,locate(shown,x,y,rect),shown,rect)
   }
   return
  }
  pointers.set(e.pointerId,{x,y});
  if(pinch){
   if(pointers.size!==2)return;
   const t=two();
   zoom=clamp(pinch.zoom*t.span/pinch.span,minZoom,4);
   panX=t.x+(pinch.panX-pinch.x)*zoom/pinch.zoom;
   panY=t.y+(pinch.panY-pinch.y)*zoom/pinch.zoom;
   transform();return
  }
  if(!drag)return;
  if(drag.type==='paint'){
   // Follow the pen's actual path on devices that batch input events.
   if(e.pointerType==='pen'&&e.getCoalescedEvents){
    for(const point of e.getCoalescedEvents())strokeTo(point.clientX,point.clientY)
   }
   strokeTo(x,y)
  }
  else{
   if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<3)return;
   drag.moved=true;
   spin((drag.az-az)-(x-drag.x)*.013/zoom,(drag.elev-elev)+(y-drag.y)*.013/zoom)
  }
 };
 function end(e){
  if(!pointers.delete(e.pointerId))return;
  if(pinch){if(!pointers.size){pinch=null;draw()}return}
  if(amending()&&e.type==='pointerup')strokeTo(e.clientX,e.clientY);
  finish(e.type!=='pointerup')
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end;
 canvas.onpointerleave=()=>{if(!drag)cursor.hidden=true};
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onwheel=e=>{
  e.preventDefault();cursor.hidden=true;
  const b=box.getBoundingClientRect();
  scaleTo(zoom*Math.exp(-e.deltaY*.0018),e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)
 };
 canvas.onkeydown=e=>{
  if(e.key.startsWith('Arrow')){
   e.preventDefault();if(!drag)spin(e.key==='ArrowLeft'?.17:e.key==='ArrowRight'?-.17:0,e.key==='ArrowUp'?-.17:e.key==='ArrowDown'?.17:0)
  }else if(e.key==='Enter'&&!drag&&!before&&mode!=='rotate'){
   e.preventDefault();prepare();
   const b=box.getBoundingClientRect(),rect=canvas.getBoundingClientRect();
   for(let r=0;r<Math.min(b.width,b.height)/2;r+=3){
    const x=b.left+b.width/2,y=b.top+b.height/2+r,hit=locate(shown,x,y,rect);
    if(hit){begin(hit,shown,rect,x,y);finish();return}
   }
   hint('Rotate the band into view first.')
  }
 };
 function keyboard(e){
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey?1:-1)}
 }
 dialog.addEventListener('keydown',keyboard);
 function editMode(k){
  if(drag||pinch)return;
  if(before){before=false;dirty=true;draw()}
  // Switching back from a strong blend must not deepen the next cut.
  if(mode==='smooth')blendStrength=depth.value;
  else strokeDepth=depth.value;
  depth.value=k==='smooth'?blendStrength:strokeDepth;
  mode=k;sync()
 }
 for(const b of dialog.querySelectorAll('[data-brush]'))b.onclick=()=>editMode(b.dataset.brush);
 for(const b of dialog.querySelectorAll('[data-axis]'))b.onclick=()=>{if(!drag){axis=b.dataset.axis;editMode(mode)}};
 for(const b of dialog.querySelectorAll('[data-scview]'))b.onclick=()=>setPose(+b.dataset.scview);
 for(const el of [size,depth]){
  el.oninput=()=>{
   const percent=mode==='smooth'&&el===depth;
   $(el.id+'Label').textContent=percent?Math.round(el.value*200)+'%':fixed(+el.value)+' mm';
   el.setAttribute('aria-valuetext',percent?Math.round(el.value*200)+'%':fixed(+el.value)+' millimetres');
   el.style.setProperty('--pct',100*(el.value-el.min)/(el.max-el.min)+'%')
  };
  el.oninput()
 }
 $('brushMirror').onclick=()=>{if(!drag&&!pinch){mirror=!mirror;sync()}};
 $('brushUndo').onclick=()=>undo(-1);$('brushRedo').onclick=()=>undo(1);
 $('brushReset').onclick=()=>{if(drag||pinch)return;applySculpt(null);record();before=false;sync();draw()};
 $('brushMinus').onclick=()=>scaleTo(zoom/1.4);$('brushPlus').onclick=()=>scaleTo(zoom*1.4);
 $('brushFit').onclick=()=>{camera=null;scaleTo(1)};
 $('brushChanges').onclick=()=>{
  if(drag||pinch)return;
  changes=before||!changes;
  if(before){before=false;dirty=true}
  sync();draw()
 };
 $('brushBefore').onclick=()=>{if(!drag&&!pinch){before=!before;dirty=true;sync();draw()}};
 $('brushApply').onclick=()=>{
  if(drag||pinch||!window.Sculpt.valid(draft.sculpt))return;
  if(dirty||measuring||before){before=false;weight(false)}
  if(!lastMass.ok)return;
  close();commit(draft.sculpt)
 };
 const resize=new ResizeObserver(()=>{
  if(!canvas.isConnected||closed)return;
  // Commit the visible stroke before the old hit map is discarded.
  if(drag)finish();
  camera=null;transform();draw()
 });
 // Reserve all weight rows before measuring the viewport.
 sync();poseButtons();weight(false);dirty=false;transform();resize.observe(box);
 return ()=>{
  closed=true;resize.disconnect();dialog.removeEventListener('keydown',keyboard);
  clearTimeout(flash);clearTimeout(detail);clearTimeout(fallback);cancelAnimationFrame(frame)
 }
}
window.SculptEditor={open};
})();
