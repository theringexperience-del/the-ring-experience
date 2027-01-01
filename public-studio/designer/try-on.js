// Keep the anchor and bore diameter in the source photograph's coordinates.
// Turning the model, aligning the finger, and zooming the picture are independent.
function tryOn(){
 remember();
 const word=wearText,design=concept(selectedIndex()),orbit={};
 const companion=slots[1-sideIndex]?.model;
 const pair=companion?sevenStack(currentSlot().model,companion,sideIndex?-1:1):null;
 let stacked=false,before=false;
 const slider=(id,key,min,max,value,step=1)=>'<label><span>'+esc(word(key))+'<output for="'+id+'"></output></span><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
 show(title(esc(word('title')))+
  '<div class="wearGrid"><div class="wearPreview"><div id="vHand" tabindex="0" aria-describedby="vHint" aria-label="'+esc(word('title'))+'"><div id="vScene">'+
  '<video playsinline muted hidden></video><img hidden alt="" draggable="false"><canvas width="480" height="480"></canvas></div></div>'+
  '<button id="sevenHide" hidden aria-pressed="false">Before</button>'+
  (pair?'<button id="sevenWearPair" hidden aria-pressed="false">Try both</button>':'')+
  '<button id="vFocus" hidden aria-pressed="false"></button></div><div class="wearControls">'+
  '<div class="wearSources"><button class="primary" id="vPhoto">'+I('image')+esc(word('photo'))+'</button><button class="secondary" id="vCamera">'+esc(word('camera'))+'</button></div>'+
  '<div class="switch" id="vModes" hidden><button id="vMove" aria-pressed="true">'+I('sliders')+esc(word('move'))+'</button><button id="vRotate" aria-pressed="false">'+I('rotate')+esc(word('rotate'))+'</button></div>'+
  '<p role="status" id="vHint">'+esc(word('choose'))+'</p><div id="vAdjust" hidden>'+
  '<div class="wearDials" id="vPlaceDials">'+slider('vSize','size',1,85,15,.1)+slider('vAngle','angle',-180,180,0)+'</div>'+
  '<div class="wearDials" id="vViewDials" hidden>'+slider('vTurn','turn',-180,180,0)+slider('vTilt','tilt',-55,55,0)+'</div>'+
  '<div id="vAuto"></div><button id="vResetView" class="secondary" hidden>'+I('reset')+esc(word('reset'))+'</button></div>'+
  '<button id="vSnap" class="primary" hidden disabled>'+I('download')+esc(word('save'))+'</button><p class="wearNote">'+I('lock')+esc(word('privacy'))+'</p></div></div>','vDialog vWear');
 const box=$('vHand'),scene=$('vScene'),t=scene.querySelector('canvas'),video=scene.querySelector('video'),pic=scene.querySelector('img');
 const hint=$('vHint'),size=$('vSize'),angle=$('vAngle'),turn=$('vTurn'),tilt=$('vTilt'),snap=$('vSnap'),cam=$('vCamera'),focus=$('vFocus');
 const move=$('vMove'),rotate=$('vRotate'),adjust=$('vAdjust'),auto=$('vAuto'),reset=$('vResetView');
 const rad=Math.PI/180,wrap=n=>((n+180)%360+360)%360-180;
 const points=new Map(),motion=window.ringMotion();
 let stopped=false,stream=null,hand=null,tracker=null,url=null,request=0;
 let x=.5,y=.5,focusAt=null,rotating=false,gesture,ready=false,saving=false;
 let imageWidth=1,imageHeight=1,span,revision=0,drawId=0,refine=0;
 function updateSave(){snap.disabled=!hand||!ready||saving||before}
 function updateDial(field){
  const v=+field.value;
  field.style.setProperty('--pct',100*(v-field.min)/(field.max-field.min)+'%');
  field.previousElementSibling.querySelector('output').textContent=field===size?+v.toFixed(1)+'%':v+'°'
 }
 function footprint(){return +size.value/100*Math.min(imageWidth,imageHeight)*span/design.cfg.diameter}
 function paint(){
  if(!hand)return;
  t.style.left=x*100+'%';t.style.top=y*100+'%';
  t.style.width=footprint()/imageWidth*100+'%';
  t.style.transform='translate(-50%,-50%) rotate('+angle.value+'deg)';
  updateDial(size);updateDial(angle)
 }
 function layout(){
  if(!hand)return;
  const w=box.clientWidth,h=box.clientHeight;
  const k=Math.min(w/imageWidth,h/imageHeight)*(focusAt?.zoom||1);
  const iw=imageWidth*k,ih=imageHeight*k;
  const edge=(n,d,f)=>d<=n?(n-d)/2:clamp(n/2-f*d,n-d,0);
  const left=edge(w,iw,focusAt?.x??.5),top=edge(h,ih,focusAt?.y??.5);
  Object.assign(scene.style,{width:iw+'px',height:ih+'px',left:left+'px',top:top+'px'});
  focus.innerHTML=I('expand')+esc(word(focusAt?'full':'focus'));
  focus.setAttribute('aria-pressed',String(!!focusAt));paint()
 }
 const resize=new ResizeObserver(layout);resize.observe(box);
 focus.onclick=()=>{
  if(!hand)return;
  if(focusAt)focusAt=null;
  else{
   const d=+size.value/100*Math.min(scene.clientWidth,scene.clientHeight);
   focusAt={x,y,zoom:clamp(.45*Math.min(box.clientWidth,box.clientHeight)/Math.max(d,1),1.65,6)}
  }
  layout()
 };
 function mode(next){
  rotating=next;
  move.setAttribute('aria-pressed',String(!next));rotate.setAttribute('aria-pressed',String(next));
  $('vPlaceDials').hidden=auto.hidden=next;$('vViewDials').hidden=reset.hidden=!next;
  box.classList.toggle('turning',next);
  hint.textContent=word(next?'orient':'place')
 }
 move.onclick=()=>mode(false);rotate.onclick=()=>mode(true);
 const compare=$('sevenHide'),both=$('sevenWearPair');
 function toggleBefore(value){
  before=value;t.style.visibility=before?'hidden':'';
  compare.textContent=before?'After':'Before';
  compare.setAttribute('aria-pressed',before);
  updateSave()
 }
 compare.onclick=()=>toggleBefore(!before);
 if(both)both.onclick=()=>{
  stacked=!stacked;toggleBefore(false);
  both.textContent=stacked?'One ring':'Try both';
  both.setAttribute('aria-pressed',stacked);
  const base=window.ringWearSpan(design.cfg,design.v,orbit);
  span=stacked?Math.max(base,window.ringWearSpan(pair.cfg,pair.v)+Math.abs(pair.offset)*2):base;
  paint();render()
 };
 function pose(){return {wear:true,wearSpan:span,stack:stacked?pair:undefined,az:+turn.value*rad,elev:+tilt.value*rad,roll:0}}
 // Paint the most recent pose just once per frame. Keep a cached mesh while
 // dragging and ask the normal studio worker for a detailed still on release.
 function render(){
  if(!hand)return;
  updateDial(turn);updateDial(tilt);
  revision++;clearTimeout(refine);ready=false;updateSave();
  if(drawId)return;
  drawId=requestAnimationFrame(()=>{
   drawId=0;if(stopped||!hand)return;
   const tick=revision,current=()=>!stopped&&!!hand&&tick===revision;
   const p=pose(),side=motion.size;
   if(t.width!==side){t.width=t.height=side}
   const now=performance.now();
   window.drawRing(t,design.cfg,design.v,{...p,quick:true,orbit});
   motion.sample(performance.now()-now);
   ready=true;updateSave();
   refine=setTimeout(()=>{
    if(!current())return;
    StudioDisplay.exportView(t,design,p,{w:780,h:780,current}).catch(()=>{})
   },145)
  })
 }
 reset.onclick=()=>{turn.value=tilt.value=0;render()};
 turn.oninput=tilt.oninput=render;
 function manual(){
  tracker?.manual();
  hint.textContent=word(rotating?'orient':'place')
 }
 size.oninput=angle.oninput=()=>{manual();paint()};
 function showControls(on){
  $('vModes').hidden=adjust.hidden=focus.hidden=snap.hidden=compare.hidden=!on;
  if(both)both.hidden=!on;
  if(!on){
   stacked=false;toggleBefore(false);
   if(both){both.textContent='Try both';both.setAttribute('aria-pressed','false')}
  }
  modal.classList.toggle('wearLoaded',on);
  $('vPhoto').className=on?'secondary':'primary';
  updateSave()
 }
 function stop(){
  request++;revision++;clearTimeout(refine);cancelAnimationFrame(drawId);drawId=0;
  points.clear();gesture=null;focusAt=null;ready=false;
  tracker?.close();tracker=null;
  stream?.getTracks().forEach(tr=>tr.stop());stream=null;
  video.onresize=null;video.srcObject=null;video.hidden=true;cam.textContent=word('camera');cam.disabled=false;
  pic.onload=pic.onerror=null;pic.removeAttribute('src');pic.hidden=true;
  if(url)URL.revokeObjectURL(url);
  url=null;hand=null;showControls(false);
  t.removeAttribute('style');scene.removeAttribute('style');
  t.getContext('2d').clearRect(0,0,t.width,t.height)
 }
 function empty(msg){
  hint.textContent=word(msg);
  const ticket=request;
  StudioDisplay.exportView(t,design,viewData[0],{w:640,h:640,current:()=>!stopped&&!hand&&request===ticket}).catch(()=>{})
 }
 function start(media){
  hand=media;
  imageWidth=media.videoWidth||media.naturalWidth;imageHeight=media.videoHeight||media.naturalHeight;
  if(!imageWidth||!imageHeight){stop();empty('unsupported');return}
  media.hidden=false;x=y=.5;size.value=15;angle.value=turn.value=tilt.value=0;
  span=window.ringWearSpan(design.cfg,design.v,orbit);
  showControls(true);mode(false);layout();render();
  tracker=followFinger(auto,hand,position=>{
   x=clamp(position.px,0,1);y=clamp(position.py,0,1);size.value=position.span;angle.value=position.angle;
   if(focusAt){focusAt.x=x;focusAt.y=y;layout()}else paint()
  },hint);
  modal.scrollTop=0
 }
 function pause(){if(document.hidden&&(stream||cam.disabled)){stop();empty('stopped')}}
 document.addEventListener('visibilitychange',pause);
 disposeGuide=()=>{
  if(stopped)return;
  stopped=true;resize.disconnect();stop();document.removeEventListener('visibilitychange',pause)
 };
 $('vPhoto').onclick=()=>pickFile('image/*',file=>{
  if(stopped)return;
  if(file.type==='image/svg+xml'||/\.svgz?$/i.test(file.name)){hint.textContent=word('unsupported');return}
  stop();const ticket=request;
  pic.onload=()=>{if(ticket===request)start(pic)};
  pic.onerror=()=>{if(ticket===request){stop();empty('unsupported')}};
  pic.src=url=URL.createObjectURL(file)
 });
 cam.onclick=async()=>{
  if(stream){stop();empty('stopped');return}
  stop();cam.disabled=true;const ticket=request;
  try{
   const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   if(stopped||ticket!==request||document.hidden){input.getTracks().forEach(track=>track.stop());return}
   stream=input;video.srcObject=input;video.muted=true;video.hidden=false;await video.play();
   if(stopped||ticket!==request)return;
   cam.textContent=word('stop');start(video);
   video.onresize=()=>{
    if(hand===video&&video.videoWidth&&video.videoHeight){
     imageWidth=video.videoWidth;imageHeight=video.videoHeight;focusAt=null;layout()
    }
   };
   for(const track of input.getVideoTracks())track.onended=()=>{if(request===ticket){stop();empty('stopped')}}
  }catch{if(ticket===request){stop();empty('unavailable')}}
  finally{if(ticket===request)cam.disabled=false}
 };
 function anchor(){
  const [a,b]=points.values();
  if(!a){gesture=null;return}
  gesture={x,y,s:+size.value,align:+angle.value,turn:+turn.value,tilt:+tilt.value,
   px:b?(a.x+b.x)/2:a.x,py:b?(a.y+b.y)/2:a.y,
   gap:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0,arc:b?Math.atan2(b.y-a.y,b.x-a.x):0}
 }
 const pointer=e=>({x:e.clientX,y:e.clientY});
 box.onpointerdown=e=>{
  if(!hand||points.size>=2||e.button!==0)return;
  e.preventDefault();box.focus({preventScroll:true});box.setPointerCapture(e.pointerId);
  points.set(e.pointerId,pointer(e));
  if(!rotating||points.size===2)manual();
  anchor();
  if(points.size===1&&!rotating){
   const r=scene.getBoundingClientRect(),u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
   const dx=(u-x)*r.width,dy=(v-y)*r.height;
   if(Math.hypot(dx,dy)>Math.max(12,+size.value*.006*Math.min(r.width,r.height))&&u>=0&&u<=1&&v>=0&&v<=1){
    // Keep the ring still if this is the first finger of a pinch.
    gesture.place={x:u,y:v}
   }
  }
 };
 box.onpointermove=e=>{
  if(!points.has(e.pointerId)||!gesture)return;
  points.set(e.pointerId,pointer(e));
  const [a,b]=points.values(),g=gesture;
  const dx=(b?(a.x+b.x)/2:a.x)-g.px,dy=(b?(a.y+b.y)/2:a.y)-g.py;
  if(g.place){
   if(Math.hypot(dx,dy)<5)return;
   g.x=g.place.x;g.y=g.place.y;g.place=null
  }
  if(b){
   size.value=clamp(g.s*Math.hypot(a.x-b.x,a.y-b.y)/g.gap,1,85);
   angle.value=wrap(g.align+(Math.atan2(b.y-a.y,b.x-a.x)-g.arc)/rad)
  }else if(rotating){
   turn.value=wrap(g.turn+dx*300/box.clientWidth);
   tilt.value=clamp(g.tilt+dy*145/box.clientHeight,-55,55);
   render();return
  }
  const r=scene.getBoundingClientRect();
  x=clamp(g.x+dx/r.width,0,1);y=clamp(g.y+dy/r.height,0,1);paint()
 };
 box.onpointerup=box.onpointercancel=box.onlostpointercapture=e=>{
  if(!points.delete(e.pointerId))return;
  if(e.type==='pointerup'&&gesture?.place){x=gesture.place.x;y=gesture.place.y;paint()}
  anchor()
 };
 box.onkeydown=e=>{
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!dir||!hand)return;e.preventDefault();
  if(rotating){
   turn.value=wrap(+turn.value+dir[0]*5);tilt.value=clamp(+tilt.value+dir[1]*5,-55,55);render()
  }else{
   manual();x=clamp(x+dir[0]*.005,0,1);y=clamp(y+dir[1]*.005,0,1);paint()
  }
 };
 // Export the whole source photo (including when the viewer is zoomed).
 // Capture placement and the camera frame synchronously, before the worker
 // renders the chosen orientation. No hand pixels are passed to that worker.
 snap.onclick=async()=>{
  if(!hand||!ready||saving)return;
  const ticket=request,current=()=>!stopped&&ticket===request;
  saving=true;updateSave();
  try{
   const k=Math.min(1,2400/Math.max(imageWidth,imageHeight));
   const w=Math.max(1,Math.round(imageWidth*k)),h=Math.max(1,Math.round(imageHeight*k));
   const out=canvas(w,h),ctx=out.getContext('2d'),d=footprint()*k,side=clamp(Math.ceil(d*1.6),512,1200),layer=canvas(side,side);
   ctx.fillStyle='#f8f2e8';ctx.fillRect(0,0,w,h);ctx.drawImage(hand,0,0,w,h);
   ctx.translate(x*w,y*h);ctx.rotate(+angle.value*rad);
   await StudioDisplay.exportView(layer,design,pose(),{current});
   if(!current())return;
   ctx.shadowColor='#2d1d1155';ctx.shadowBlur=d*.018;ctx.shadowOffsetY=d*.01;
   ctx.drawImage(layer,-d/2,-d/2,d,d);
   const blob=await new Promise(resolve=>out.toBlob(resolve,'image/jpeg',.96));
   if(!blob)throw Error();
   if(current())download(blob,'Ring-Studio-preview.jpg')
  }catch{if(current())toast(word('invalid'))}
  finally{saving=false;if(!stopped)updateSave()}
 };
 empty('choose')
}
