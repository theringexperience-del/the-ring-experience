// A separate client view keeps the reference, internal weights, job numbers,
// teaching controls and notes off the presentation and the customer PNG.
(()=>{
'use strict';
const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const frame=()=>new Promise(r=>requestAnimationFrame(r));
const number=i=>String(i+1).padStart(2,'0');
// One offscreen renderer for the active ring, inspector and presentation.
// Keep the last request for each visible canvas while a frame is in flight.
// A revision check on both sides of the work discards superseded views.
let renderer,active,watchdog,idle,disabled=false;
const pending=new Map(),controllers=new WeakMap();
// Phones can discard a canvas while the page is suspended. Its layout
// size may be unchanged, so a resize observer alone cannot recover it.
function resume(){
 if(document.hidden)return;
 for(const t of document.querySelectorAll('canvas'))controllers.get(t)?.restore();
 // Do not let a suspended worker hold the new detail pass until timeout.
 if(renderer&&active&&!active.current()){release();complete()}
}
if(typeof document!=='undefined')document.addEventListener?.('visibilitychange',resume);
// Only the environment name is shared with the showroom. The light
// direction belongs to the current view, not the saved jewellery model.
const lightKey='tre.public.lighting.v1';
if(typeof location!=='undefined'){
 let mode=new URLSearchParams(location.search).get('light');
 if(!mode)try{mode=sessionStorage.getItem(lightKey)}catch{}
 const option=window.ringLights.find(item=>item.mode===mode);
 if(option){
  window.ringLight={mode:option.mode,angle:option.angle};
  if(document.body)document.body.dataset.light=mode
 }
}
const getLight=()=>({...window.ringLight});
function setLight(mode,angle=window.ringLight.angle){
 const option=window.ringLights.find(item=>item.mode===mode);
 if((!option&&!['daylight','boutique','evening'].includes(mode))||!Number.isFinite(angle))return getLight();
 if(mode!==window.ringLight.mode||angle!==window.ringLight.angle){
  if(option&&mode!==window.ringLight.mode)try{sessionStorage.setItem(lightKey,mode)}catch{}
  if(document.body)document.body.dataset.light=mode;
  window.ringLight={mode,angle};
  // The light dialog and main view share one WebGL context. Let the
  // foreground scrub continuously and update covered views on pause.
  const dialog=document.querySelector('dialog[open]');
  for(const t of document.querySelectorAll('canvas'))controllers.get(t)?.relight(dialog&&!dialog.contains(t))
 }
 return getLight()
}
function snapshot(cfg){
 return {...cfg,gems:cfg.gems?.map(g=>({...g}))||[]}
}
function workerModel(cfg){
 return {...cfg,ref:undefined,trace:undefined,gems:cfg.gems?.map(g=>({...g,tile:undefined}))}
}
function release(){
 if(!renderer)return;
 renderer.onmessage=renderer.onerror=renderer.onmessageerror=null;
 renderer.terminate();renderer=null
}
function complete(payload){
 clearTimeout(watchdog);
 const job=active;active=null;
 const {image,view}=payload||{};
 try{
  if(!job?.current()){job?.resolve?.(null);return}
  const {t,design,pose,w,h}=job;
  if(image&&view&&image.width===w&&image.height===h){
   try{
    if(view.hits){
     view.pick=window.ringPicker(view.hits,w,h,design.cfg,design.v,view.scale);
     delete view.hits
    }
    t.width=w;t.height=h;t.getContext('2d').drawImage(image,0,0);
    job.resolve?.(view);return
   }catch{/* A detached bitmap can still be redrawn locally. */}
  }
  t.width=w;t.height=h;
  const result=drawRing(t,design.cfg,design.v,pose);
  job.resolve?.(result)
 }catch(error){
  if(!job?.reject)throw error;
  job.reject(error)
 }finally{
  image?.close?.();pump()
 }
}
// Detached export canvases must not cancel each other. Interactive jobs
// supply a revision check so an old image can never overwrite a new stroke.
function exportView(t,design,pose={},options={}){
 return new Promise((resolve,reject)=>{
  const {w=t.width,h=t.height,current=()=>true}=options;
  const cfg=snapshot(design.cfg);
  pose={...pose,light:pose.light||getLight()};
  if(pose.stack)pose.stack={...pose.stack,cfg:snapshot(pose.stack.cfg)};
  pending.set(Symbol(),{t,design:{cfg,v:design.v},pose,w,h,current,resolve,reject});
  pump()
 })
}
function fallbackToCanvas(){
 clearTimeout(watchdog);disabled=true;release();
 requestAnimationFrame(()=>complete())
}
function pump(){
 if(active)return;
 clearTimeout(idle);
 while(pending.size){
  const [target,job]=pending.entries().next().value;
  pending.delete(target);
  if(job.current()){active=job;break}
  job.resolve?.(null)
 }
 if(!active){if(renderer)idle=setTimeout(release,15000);return}
 if(disabled||!window.Worker||!window.OffscreenCanvas)return fallbackToCanvas();
 try{
  if(!renderer){
   const code='const window=self;\n'+document.getElementById('facets').textContent+'\n'+document.getElementById('renderer').textContent+
    '\nself.onmessage=({data:{w,h,c,v,pose}})=>{const t=new OffscreenCanvas(w,h);const view=drawRing(t,c,v,{...pose,transferHits:true});const image=t.transferToImageBitmap();self.postMessage({image,view},view.hits?[image,view.hits.buffer]:[image])}';
   const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   try{renderer=new Worker(url)}finally{URL.revokeObjectURL(url)}
   renderer.onmessage=e=>complete(e.data);
   renderer.onerror=e=>{e.preventDefault();fallbackToCanvas()};
   renderer.onmessageerror=fallbackToCanvas
  }
  const {w,h,pose,design:{cfg,v}}=active;
  const view={...pose,light:pose.light||getLight()};
  if(view.stack)view.stack={...view.stack,cfg:workerModel(view.stack.cfg)};
  renderer.postMessage({w,h,c:workerModel(cfg),v,pose:view});
  watchdog=setTimeout(fallbackToCanvas,6000)
 }catch{fallbackToCanvas()}
}
function rotate(t,design,position,update){
 controllers.get(t)?.dispose();
 const pointers=new Map(),gpu=window.studioGPU;
 gpu?.warm?.();
 let mesh={},motion,observer,relight,disposed=false;
 // A stone edit must not zoom or recenter its band. Hold the same scale
 // across fast GPU frames and the detailed render. A gesture, a new pose
 // or an actual band edit starts a new frame. Never export this UI state.
 const holdFrame=['workRing','szLook','acLook','rsLive'].includes(t.id);
 let framing,camera,fitButton,displayed;
 function capture(view,pose){
  if(!view)return;
  camera=view.camera;
  displayed={pose,design,camera};
  if(!holdFrame)return;
  if(view.clipped&&!fitButton){
   fitButton=document.createElement('button');fitButton.type='button';
   fitButton.className='ringReframe';
   fitButton.textContent=window.edTranslate?.('fitView')||'Fit view';
   fitButton.onclick=()=>{camera=null;angle.zoom=1;paint(true)};
   t.parentNode.append(fitButton)
  }
  if(fitButton)fitButton.hidden=!view.clipped
 }
 let start,pinch,id=0,detail,angle,preview=false,orbit={},revision=0,width=0,height=0;
 function settle(){
  clearTimeout(detail);
  // Resolve full detail even when the user pauses without lifting a finger.
  detail=setTimeout(()=>paint(),pointers.size?128:64)
 }
 function paint(quick=false){
  // Consume only the most recent pose once per frame, even if touch events
  // and changes to the measurements arrive together.
  if(disposed)return;
  clearTimeout(detail);preview=quick;revision++;
  if(id)return;
  id=requestAnimationFrame(()=>{
   id=0;
   if(!t.isConnected||!t.clientWidth||!t.clientHeight){width=height=0;return}
   if(!motion||width!==t.clientWidth){
    const target=limit(Math.round(t.clientWidth*1.65),480,720);
    motion=window.ringMotion(target,limit(Math.round(t.clientWidth*1.14),412,556))
   }
   width=t.clientWidth;height=t.clientHeight;
   const ratio=limit(height/width,t.id==='workRing'?.38:.55,1);
   const c=design.cfg;
   const key=[width,height,angle.az,angle.elev,angle.roll,angle.zoom,angle.explode,
    c.diameter,c.width,c.thickness,c.style,c.profile,!!c.bare].join('|');
   if(framing!==key){camera=null;framing=key}
   const pose={...angle,light:getLight()};
   if(camera)pose.camera=camera;
   function software(w){
    const h=Math.round(w*ratio);
    if(t.width!==w||t.height!==h){t.width=w;t.height=h}
    const now=performance.now();
    capture(drawRing(t,design.cfg,design.v,{...pose,quick:true,orbit}),pose);
    motion.sample(performance.now()-now)
   }
   if(preview){
    try{
     if(gpu?.draw(t,design,pose,mesh,width,ratio))capture(mesh.view,pose);
     else software(motion.size);
     settle();return
    }catch{/* Try the independent detail renderer if the motion buffer failed. */}
   }
   // Keep the geometry cache between short pauses in a drag.
   const cap=matchMedia('(max-width:600px)').matches?1200:1440;
   const w=limit(Math.round(width*limit(devicePixelRatio,2,3)),720,cap);
   const ticket=revision;
   const current=()=>!disposed&&t.isConnected&&revision===ticket&&t.clientWidth===width&&t.clientHeight===height;
   pending.set(t,{t,design,pose,w,h:Math.round(w*ratio),current,resolve:view=>capture(view,pose),
    // Allocation pressure can take down both the worker and a large CPU
    // frame. Recover once at phone resolution, without a redraw loop.
    reject(error){
     if(!current())return;
     try{software(Math.min(motion.size,480))}
     catch{console.error('Ring preview unavailable',error)}
    }});
   pump()
  })
 }
 const applyPose=pose=>{camera=null;angle={az:.46,elev:.59,zoom:1,...pose};anchor();update?.(angle);paint(true)};
 const reset=()=>applyPose({...position,zoom:1,explode:false});
 function restore(){
  if(disposed)return;
  pointers.clear();start=pinch=null;
  if(id){cancelAnimationFrame(id);id=0}
  if(t.isConnected&&t.clientWidth&&t.clientHeight)paint(true)
 }
 t.addEventListener?.('contextrestored',restore);
 // Reframe without replacing the controller or touching the draft.
 // Split view and rotation can move the same canvas through a hidden panel.
 function resize(){
  if(disposed)return;
  if(!t.isConnected||!t.clientWidth||!t.clientHeight){width=height=0;return}
  if(!id&&(width!==t.clientWidth||height!==t.clientHeight))paint(true)
 }
 if(window.ResizeObserver){
  observer=new ResizeObserver(resize);
  observer.observe(t)
 }
 const watch=t.id==='workRing'||!observer;
 if(watch)window.addEventListener?.('resize',resize);
 if(t.id==='workRing')window.addEventListener?.('orientationchange',restore);
 function span(){
  const [a,b]=pointers.values();
  return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
 }
 function anchor(){
  if(pointers.size===2)pinch={span:span(),zoom:angle.zoom};
  else if(pointers.size===1)start={...pointers.values().next().value,az:angle.az,elev:angle.elev}
 }
 t.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return;
  clearTimeout(detail);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  t.setPointerCapture(e.pointerId);anchor()
 };
 t.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2)angle.zoom=limit(pinch.zoom*span()/pinch.span,.65,2.2);
  else{
   angle.az=start.az-(e.clientX-start.x)*.013;
   angle.elev=limit(start.elev+(e.clientY-start.y)*.013,-1.7,1.7)
  }
  paint(true)
 };
 t.onpointerup=t.onpointercancel=t.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId))return;
  anchor();
  if(!pointers.size&&preview)settle()
 };
 t.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')angle.az+=e.key==='ArrowLeft'?.21:-.21;
  else angle.elev=limit(angle.elev+(e.key==='ArrowUp'?-.18:.18),-1.7,1.7);
  paint(true)
 };
 // Map client coordinates through object-fit:contain into a sub-frustum.
 // Both picking and magnification use the last *visible* camera, even if a
 // newer pose has been queued. The loupe is rerendered at its own DPI.
 function crop(clientX,clientY,factor,w,h){
  if(disposed||!displayed||!w||!h)return null;
  const box=t.getBoundingClientRect();
  const width=Math.min(box.width,box.height*t.width/t.height),height=width*t.height/t.width;
  const x=clientX-box.left-(box.width-width)/2,y=clientY-box.top-(box.height-height)/2;
  if(!(x>=0&&x<=width&&y>=0&&y<=height&&width>0&&height>0))return null;
  const a=displayed.camera;
  return {x:.5+(a.x*width-x)*factor/w,y:.5+(a.y*height-y)*factor/h,scale:a.scale*width*factor/w}
 }
 const controller={reset,restore,get angle(){return angle},get camera(){return displayed?.camera},get design(){return design},
  relight(background=false){
   clearTimeout(relight);
   if(background)relight=setTimeout(()=>paint(true),110);
   else paint(true)
  },
  dispose(){
   if(disposed)return;
   disposed=true;clearTimeout(detail);clearTimeout(relight);if(id)cancelAnimationFrame(id);
   t.removeEventListener?.('contextrestored',restore);
   if(watch)window.removeEventListener?.('resize',resize);
   if(t.id==='workRing')window.removeEventListener?.('orientationchange',restore);
   t.onpointerdown=t.onpointermove=t.onpointerup=t.onpointercancel=t.onlostpointercapture=t.onkeydown=null;
   observer?.disconnect();fitButton?.remove();pending.delete(t);controllers.delete(t)
  },
  hit(x,y){
   const camera=crop(x,y,1,10,10);
   if(!camera)return null;
   const {pose,design:{cfg,v}}=displayed;
   return drawRing({width:20,height:20,getContext:()=>null},cfg,v,{...pose,camera,quick:true,orbit,partsOnly:true})
  },
  magnify(target,x,y,factor=2.4,options={}){
   const {w=target.width,h=target.height,current=()=>true}=options;
   const camera=crop(x,y,factor,target.clientWidth||w,target.clientHeight||h);
   if(!camera)return Promise.resolve(null);
   const source=displayed;
   return exportView(target,source.design,{...source.pose,camera},{w,h,current:()=>!disposed&&source.design===design&&current()})
  },
  change(next,pose){
   design=next;orbit={};mesh={};
   if(!holdFrame)camera=null;
   if(pose){camera=null;position=pose;angle={az:.46,elev:.59,...position,zoom:position.zoom??1};anchor();update?.(angle)}
   paint(true)
  },
  // A change of camera alone keeps the uploaded mesh and CPU orbit cache.
  spin(delta){angle.az+=delta;paint(true)},
  zoom(n){angle.zoom=limit(angle.zoom+n,.65,2.2);paint(true)},
  explode(){angle.explode=!angle.explode;if(angle.explode){angle.elev=.97;angle.az=.42;angle.roll=0}
   update?.(angle);paint(true)}
 };
 controllers.set(t,controller);
 applyPose(position);
 return controller
}
async function sheet(items,caption,download,angle){
 const all=items.length>1;
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const paper=canvas(1600,(all?1850:1610)+Math.max(0,items[0].cfg.gems.length-3)*53),ctx=paper.getContext('2d');
 ctx.fillStyle='#f6f2ec';ctx.fillRect(0,0,paper.width,paper.height);
 function type(t,x,y,font,colour='#37261d',alignment='left',width=1450){
  ctx.font=font;ctx.fillStyle=colour;ctx.textAlign=alignment;ctx.fillText(t,x,y,width)
 }
 type('T H E   R I N G   E X P E R I E N C E',63,74,'bold 23px Arial','#88623e');
 type('N E G O M B O',1537,74,'22px Arial','#88623e','right');
 ctx.fillStyle='#d3c3b3';ctx.fillRect(63,107,1474,2);
 type(all?'Your ring collection':items[0].name,63,198,'72px Georgia');
 const c=items[0].cfg;
 const {metalName,profileName,stoneLabels,engravingLabel}=window.designCaption;
 type(metalName(c)+'  ·  '+c.finish+'  ·  '+profileName(c)+'  ·  Ø '+c.diameter+' mm inside  ·  '+BandEditor.summary(c),63,255,'30px Arial','#73583f');
 const settings=['Full bezel','Claw basket','Split shank','Beaded halo'];
 const describe=d=>[window.RingReference.styles[d.cfg.style||'classic'],d.cfg.bare?'Band only':window.RingSettings?.label(d.cfg,d.v)||settings[d.v]].join('  ·  ');
 for(let i=0;i<items.length;i++){
  const d=items[i],x=all?63+i%2*748:63,y=308+(all?Math.floor(i/2)*582:0);
  const w=all?726:1474,h=all?560:920;
  ctx.beginPath();ctx.roundRect(x,y,w,h,26);ctx.fillStyle='#fffdfa';ctx.fill();
  const t=canvas(w-32,h-(all?108:42));
  await exportView(t,d,{...(all?d.angle:angle),zoom:all?.95:angle?.zoom||1});
  ctx.drawImage(t,x+16,y+21);
  if(all)type(number(i)+'   /   '+describe(d),x+w/2,y+h-39,'33px Georgia','#402c1d','center',w-45);
  await frame()
 }
 let y=all?1510:1282;
 type(all?'Ring details':describe(items[0]),63,y,'37px Georgia');
 const lines=c.bare?['Band only']:stoneLabels(c,items[0].v);
 const engraving=engravingLabel(c);
 if(engraving)lines.push('Engraving   ·   '+engraving);
 for(const line of lines)type(line,63,y+=53,'29px Arial','#674d3b');
 type('Design preview   ·   Final proportions and stone placement may vary.',800,paper.height-52,'25px Arial','#705e50','center');
 const blob=await new Promise(r=>paper.toBlob(r,'image/png'));
 if(!blob)throw Error('Image unavailable. Try again.');
 download(blob,all?'The-Ring-Experience-Collection.png':'The-Ring-Experience-'+items[0].name.replaceAll(' ','-')+'.png')
}
function present({items,show,modal,caption,download,choose,I,fail}){
 let current=-1,orbit;
 const id=k=>modal.querySelector('#'+k);
 show('<header class="showTitle"><div><small>THE RING EXPERIENCE</small><h2>Your ring collection</h2></div><button data-do="close" class="closeX" aria-label="Close presentation">'+I('close')+'</button></header>'+
  '<div class="showMaterial"></div><div id="showroom"></div><div class="showFoot"></div>','presentation');
 modal.querySelector('.showMaterial').textContent=caption;
 const body=id('showroom'),foot=modal.querySelector('.showFoot');
 function exportButton(){
  const btn=id('clientImage');
  btn.onclick=async()=>{
   const content=btn.innerHTML;
   try{
    btn.disabled=true;btn.textContent='Preparing…';await frame();
    await sheet(current<0?items:[items[current]],caption,download,orbit?.angle)
   }catch(err){fail(err)}finally{btn.disabled=false;btn.innerHTML=content}
  }
 }
 function grid(){
  orbit=null;current=-1;
  body.className='showGrid';
  body.innerHTML=items.map((d,i)=>'<button data-look="'+i+'"><canvas width="700" height="450"></canvas><span><small>'+number(i)+'</small>'+d.name+'</span>'+I('expand')+'</button>').join('');
  body.querySelectorAll('button').forEach((button,i)=>{
   const d=items[i],t=button.querySelector('canvas'),source=d.source;
   if(source?.dataset.ready==='yes'){
    t.width=source.width;t.height=source.height;t.getContext('2d').drawImage(source,0,0)
   }else{
    pending.set(t,{t,design:d,pose:d.angle,w:t.width,h:t.height,current:()=>t.isConnected});
    pump()
   }
   button.onclick=()=>spotlight(i)
  });
  foot.innerHTML='<span>Choose a ring to see it up close.</span><button class="secondary" id="clientImage">'+I('download')+'Save collection</button>';
  exportButton()
 }
 function spotlight(n){
  current=(n+items.length)%items.length;
  const d=items[current];
  body.className='showDetail';
  body.innerHTML='<div class="line showPick"><button class="link" id="allDesigns">'+I('back')+'All four</button><span>'+number(current)+' / 04</span></div>'+
   '<div class="showTurn"><canvas tabindex="0" aria-label="Rotate '+d.name+' by dragging or using the arrow keys"></canvas><button id="prevLook" class="closeX" aria-label="Previous design">'+I('back')+'</button><button id="nextLook" class="closeX" aria-label="Next design">'+I('arrow')+'</button></div>'+
   '<h2>'+d.name+'</h2><small>Drag to rotate · Pinch to zoom</small>';
  id('allDesigns').onclick=grid;id('prevLook').onclick=()=>spotlight(current-1);id('nextLook').onclick=()=>spotlight(current+1);
  orbit=rotate(body.querySelector('canvas'),d,d.angle);
  foot.innerHTML='<button class="secondary" id="clientImage">'+I('download')+'Save image</button><button id="pickLook" class="primary">Choose design '+I('check')+'</button>';
  id('pickLook').onclick=()=>choose(d.index);
  exportButton()
 }
 grid()
}
// Dimension arrows are tied to the actual ring bore and rectangular stock.
function measure(c){
 const ratio=62/(c.diameter/2+c.thickness),outer=62,bore=outer-c.thickness*ratio;
 const x=92,mid=111,diameter=Number(c.diameter.toFixed(3))+' mm';
 const scale=Math.min(124/c.width,58/c.thickness),w=c.width*scale,h=c.thickness*scale;
 const l=268-w/2,r=268+w/2,y=mid-h/2;
 const arrow=(x,y,a,b)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="#11685c" stroke-width="1.5" marker-start="url(#dimArrow)" marker-end="url(#dimArrow)"/>';
 const label=(x,y,str,weight=500)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="#473425" font-size="12" font-weight="'+weight+'">'+str+'</text>';
 return '<svg viewBox="0 0 384 213" role="img" aria-label="Inside diameter and a cut through rectangular band stock"><defs><marker id="dimArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" fill="#11685c"/></marker><linearGradient id="silverBar" x2=".8" y2="1"><stop stop-color="#95999b"/><stop offset=".44" stop-color="#fff"/><stop offset=".99" stop-color="#a9afae"/></linearGradient></defs>'+
  label(x,22,'Inside diameter',650)+label(268,22,'Band cross-section',650)+
  '<circle cx="92" cy="111" r="62" fill="url(#silverBar)" stroke="#706b63"/><circle cx="92" cy="111" r="'+bore+'" stroke="#706b63" fill="white"/>'+
  arrow(x-bore,mid,x+bore,mid)+(bore<40?'':label(x,mid-9,diameter))+
  '<rect x="'+l+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#silverBar)" stroke="#726859"/>'+
  arrow(l,y-8,r,y-8)+label(268,y-17,c.width+' mm wide')+arrow(r+8,y,r+8,y+h)+label(268,mid+h/2+24,c.thickness+' mm thick')+
  label(x,198,bore<40?diameter:'Finger opening')+label(268,198,'Base dimensions')+'</svg>'
}
window.StudioDisplay={rotate,present,measure,exportView,setLight,getLight,controller:t=>controllers.get(t)}
})();
