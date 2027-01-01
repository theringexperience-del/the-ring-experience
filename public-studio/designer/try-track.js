// The ring sits between the finger base and its first joint. Pixel distances
// set the visual scale only. Neither the camera nor a photo can measure fit.
function followFinger(container,hand,apply,hint){
 const word=wearText;
 const video=hand.tagName==='VIDEO',settings=document.createElement('div');
 settings.className='edTracker';
 settings.innerHTML='<button class="secondary" id="edFollow">'+esc(word('auto'))+'</button>'+
  '<select id="edFinger" aria-label="'+esc(word('finger'))+'">'+
  [[13,'finger'],[5,'index'],[9,'middle'],[17,'little']].map(([i,key])=>'<option value="'+i+'">'+esc(word(key))+'</option>').join('')+'</select>'+
  '<small>'+esc(word('optional'))+'</small>';
 container.append(settings);
 const button=$('edFollow'),pick=$('edFinger');
 let worker,alive=true,timeout,frameId,prev=null,last=0,miss=0;
 function halt(message){
  worker?.terminate();worker=null;clearTimeout(timeout);cancelAnimationFrame(frameId);
  button.textContent=word('auto');prev=null;miss=0;
  if(message)hint.textContent=message
 }
 function fallback(){halt(word('fallback'))}
 function place(points){
  if(!points.length){
   miss++;
   if(miss===1||miss===9)hint.textContent=word('nohand');
   if(miss>6)prev=null;
   return
  }
  miss=0;
  const width=hand.videoWidth||hand.naturalWidth,height=hand.videoHeight||hand.naturalHeight;
  if(!width||!height)return;
  const pt=i=>[(points[i].x-.5)*width,(points[i].y-.5)*height];
  const finger=+pick.value,[ax,ay]=pt(finger),[bx,by]=pt(finger+1);
  const delta=i=>Math.hypot(pt(i)[0]-ax,pt(i)[1]-ay);
  const gap=Math.min(finger===5?Infinity:delta(finger-4),finger===17?Infinity:delta(finger+4));
  const len=Math.hypot(bx-ax,by-ay);
  const px=.5+(.61*ax+.39*bx)/width,py=.5+(.61*ay+.39*by)/height;
  const span=clamp((.48*gap+.325*len)*100/Math.min(width,height),1,85);
  let angle=Math.atan2(bx-ax,ay-by)*180/Math.PI;
  const now={px,py,span,angle};
  if(prev&&video){
   const k=clamp(.38+Math.hypot(px-prev.px,py-prev.py)*5,.38,.9);
   for(const key of ['px','py','span'])now[key]=prev[key]+k*(now[key]-prev[key]);
   now.angle=prev.angle+((angle-prev.angle+540)%360-180)*k;
   now.angle=(now.angle+540)%360-180
  }
  prev=now;
  apply(now);hint.textContent=word(video?'tracking':'found')
 }
 async function send(time){
  const active=worker;
  if(!active||!alive)return;
  if(video&&(time-last<55||hand.readyState<2)){frameId=requestAnimationFrame(send);return}
  last=time;
  try{
   const frame=await createImageBitmap(hand);
   if(worker!==active){frame.close();return}
   active.postMessage({frame,time,video},[frame]);
   timeout=setTimeout(fallback,6500)
  }catch{if(worker===active)fallback()}
 }
 function start(){
  if(worker){halt(word('manual'));return}
  hint.textContent=word('loading');button.textContent=word('pause');
  try{
   const instance=worker=new Worker('/studio/ring-hand/v1/tracker.js');
   worker.onmessage=e=>{
    if(!alive||worker!==instance)return;
    clearTimeout(timeout);
    if(e.data.failed)return fallback();
    if(!e.data.ready){
     place(e.data.points);
     if(!video){halt();return}
    }
    frameId=requestAnimationFrame(send)
   };
   worker.onerror=()=>{if(worker===instance)fallback()};worker.postMessage({video});timeout=setTimeout(fallback,30000)
  }catch{fallback()}
 }
 button.onclick=start;pick.onchange=()=>{prev=null;if(!worker)start()};
 // A manual try-on never downloads or runs a hand model. The camera
 // keeps its live tracking when started explicitly with Auto place.
 return {manual(){if(worker)halt(word('manual'))},close(){alive=false;halt();settings.remove()}}
}
