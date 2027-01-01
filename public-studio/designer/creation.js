// Shared guest replay. The export captures only this design canvas, with
// no camera, hand photo, price, sound, customer details or network request.
function creationReplay(){
 if(invalidPlan())return;
 const v=currentHead(),cfg=c,silver=cfg.metal==='silver',set=!cfg.bare;
 const stock=metalFor(cfg,v),check=inspectRing(),goal=currentSlot().goal;
 const rough={...cfg,finish:'satin',engraving:null,inlay:null};
 const metal=metalName(cfg),vol=stock.ok?stock.band/stock.density:0;
 const weight=stock.ok;
 const stages=[
  [0,'Stock','The blank',metal,stock.length?'Approximate strip length '+num(stock.length)+' mm before profiling.':'This shaped blank shows the profile. Confirm the starting stock and offcuts at the bench.'],
  [1.5,'Form','Into a circle','Ø '+cfg.diameter+' mm inside','Form the band to fit. Modelled width '+check.range.text+'. Check the fit with a matching sizer.'],
  [4.5,set?'Set':'Fit',set?'Setting the stones':'Finding the fit',set?RS.label(cfg,v)+' · '+cfg.gems.map(g=>g.name).join(' + '):profileName(cfg)+' profile',
   set?cfg.gems.map(g=>g.name+' · '+dims(g)).join(' / ')+'. Check the seat and clearance with the actual stones.':'Thinnest centre section ≈ '+num(check.minGauge)+' mm. Check comfort and edge clearance.'],
  [7,'Finish','Finishing touches',finishes[cfg.finish]+(cfg.inlay?' · Inlay':'')+(cfg.engraving?' · Engraving':''),'Check the surface and edges before the final polish. '+(cfg.inlay?'The inlay is a visual preview. Check channel depth separately.':'')],
  [8.6,'Reveal',styleName(cfg),metal+' · '+finishes[cfg.finish],weight?'Estimated finished band '+grams(stock.band)+'. Check the final weight on a scale.':'Confirm the finished weight on a scale.']
 ];
 const flags=[...check.notes];
 if(set)flags.push(metalExclusions(cfg,stock));
 if(cfg.inlay)flags.push('Extra metal for the inlay is excluded.');
 if(!silver&&weight)flags.push('Estimated at '+num(stock.density,3)+' g/cm³. Check your alloy density.');
 const canRecord=window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream;
 const mime=canRecord&&['video/mp4;codecs=avc1.42E01F','video/webm;codecs=vp8','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported?.(t));
 show(title('Creation replay')+
  '<div class="crLayout"><canvas id="crFilm" width="720" height="900" aria-label="Your ring from shaped blank to finished design"></canvas>'+
  '<div class="crPanel"><div class="crRow"><button id="crPlay" class="secondary">Play</button>'+
  '<input type="range" min="0" max="12" value="0" step=".01" id="crSeek" aria-label="Replay time in seconds"><span id="crClock"></span></div>'+
  '<div class="crTabs">'+stages.map(([time,name],i)=>'<button data-cr="'+i+'">'+name+'</button>').join('')+'</div>'+
  '<p id="crNote" aria-live="polite"></p><div class="crStock">'+
  (weight?'<b>Prepare ≈ '+grams(stock.total)+'</b><span>'+grams(stock.stock)+' band stock'+(stock.mounting?' + '+grams(stock.mounting)+' settings':'')+' + '+grams(stock.extra)+' extra'+'</span>':
   vol?'<b>Band volume ≈ '+num(vol*1000,1)+' mm³</b>':'<b>Confirm stock at the bench</b>')+
  '<details><summary>Workshop checks'+(flags.length?' · '+flags.length:'')+'</summary>'+
  (vol?'<label>'+(silver?'Available silver (g)':'Alloy density (g/cm³)')+'<input type="text" inputmode="decimal" autocomplete="off" id="crStock" min=".001" max="'+(silver?'5000':'25')+'" step=".001"></label><span id="crResult" role="status"></span>':'')+
  flags.map(note=>'<p>'+esc(note)+'</p>').join('')+'<p>Illustrative forming sequence. Your jeweller checks the method, strength and fit before making.</p></details></div>'+
  '<button id="crExport" class="primary" '+(mime?'':'disabled')+'>'+I('download')+'Create video</button><small id="crStatus" role="status"></small></div></div>','vDialog creation');
 const film=$('crFilm'),ctx=film.getContext('2d'),scene=canvas(480,384);
 const seek=$('crSeek'),play=$('crPlay'),save=$('crExport'),status=$('crStatus'),clock=$('crClock');
 const tabs=[...modal.querySelectorAll('[data-cr]')],field=$('crStock');
 if(field){
  if(silver&&goal)field.value=goal;
  field.oninput=()=>{
   const x=RingDecimal.read(field),delta=x-stock.total;
   $('crResult').textContent=!x?field.validationMessage:!silver?'Prepare ≈ '+grams(stock.total*x/stock.density):
    Math.abs(delta)<.0005?'Matches the estimate.':num(Math.abs(delta),3)+' g '+(delta<0?'short':'to spare')
  };field.oninput()
 }
 const idle=mime?'12 s · Silent · Created on your device'+(cfg.engraving?' · Engraving visible':''):'Video export is unavailable here. You can still watch the replay.';
 status.textContent=idle;
 let t=0,index=-1,frame=0,start=0,revision=0,dead=false,record=null,movie=null,settle;
 // Use the same frame budget as the editor. During recording the scene
 // has a larger budget and resolution floor, while text stays at 720p.
 const orbit={},motion=window.ringMotion(480),video=window.ringMotion(456);
 const gradient=ctx.createRadialGradient(360,390,80,360,398,625);
 gradient.addColorStop(0,'#fffefa');gradient.addColorStop(1,'#e8dac6');
 function line(text,y,font,color='#472e1c'){
  ctx.font=font;ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(text,360,y,634)
 }
 function composite(image,i){
  const stage=stages[i];
  ctx.fillStyle=gradient;ctx.fillRect(0,0,720,900);
  line('T H E   R I N G   E X P E R I E N C E',76,'bold 21px Arial','#906c47');
  ctx.fillStyle='#c5a787';ctx.fillRect(318,108,84,2);
  const fade=Math.min(Math.abs(t-7),set?Math.abs(t-4.5):1);
  ctx.globalAlpha=.18+.82*Math.min(1,fade/.22);
  ctx.drawImage(image,18,137,684,547);ctx.globalAlpha=1;
  line(stage[2],754,'53px Georgia');
  line(stage[3],805,'27px Arial','#695440');
  line('N E G O M B O     ·     S R I   L A N K A',865,'bold 15px Arial','#906c47')
 }
 function ease(x){x=clamp(x,0,1);return x*x*(3-2*x)}
 function draw(detail=false){
  const ticket=++revision;
  const i=stages.findLastIndex(s=>t>=s[0]);
  if(i!==index){
   index=i;
   tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
   $('crNote').textContent=stages[i][4]
  }
  seek.value=t;clock.textContent='0:'+String(Math.floor(t)).padStart(2,'0');
  const form=ease((t-1.5)/2.8);
  const pose={form,assembly:!set?1:i<2?0:Math.max(.001,ease((t-4.6)/2.15)),
   az:.12+.18*ease(t/1.5)-.53*form+.88*ease((t-4.3)/2.5)-1.05*ease((t-7)/5),
   elev:.82-.23*form+.46*ease((t-4.1)/.7)-.51*ease((t-5.1)/2),
   roll:-.12+.28*ease((t-6)/5)};
  const model=i<3?rough:cfg;
  const w=record?video.size+144:motion.size;
  if(scene.width!==w){scene.width=w;scene.height=Math.round(w*.8)}
  const stamp=performance.now();
  window.drawRing(scene,model,v,{...pose,quick:true,orbit:form===1&&(pose.assembly===0||pose.assembly===1)?orbit:null});
  const elapsed=performance.now()-stamp;
  if(record)video.sample(elapsed*.45);else motion.sample(elapsed);
  composite(scene,i);
  clearTimeout(settle);
  if(detail)settle=setTimeout(()=>{
   const sharp=canvas(720,576),current=()=>!dead&&ticket===revision;
   StudioDisplay.exportView(sharp,{cfg:model,v},pose,{current}).then(()=>{if(current())composite(sharp,i)}).catch(()=>{})
  },120)
 }
 function pause(){
  cancelAnimationFrame(frame);frame=0;play.textContent=t===12?'Replay':'Play'
 }
 function tick(now){
  if(dead)return;
  t=clamp((now-start)/1000,0,12);draw(t===12);
  if(t===12){pause();if(record?.state==='recording')record.stop()}
  else frame=requestAnimationFrame(tick)
 }
 function run(){
  pause();if(t>=12)t=0;
  play.textContent='Pause';start=performance.now()-t*1000;frame=requestAnimationFrame(tick)
 }
 play.onclick=()=>{if(frame){pause();draw(true)}else run()};
 seek.oninput=()=>{t=+seek.value;pause();draw(true)};
 tabs.forEach((b,i)=>b.onclick=()=>{t=stages[i][0]+[.6,1.6,1,.8,1.6][i];pause();draw(true)});
 function lock(on){
  play.disabled=seek.disabled=on;tabs.forEach(b=>b.disabled=on);
  save.textContent=on?'Cancel export':movie?'Save video':'Create video'
 }
 let stream;
 function stopCapture(){
  stream?.getTracks().forEach(track=>track.stop());stream=null
 }
 function cancel(message){
  pause();const active=record;record=null;
  if(active?.state==='recording')active.stop();
  stopCapture();if(!dead){lock(false);status.textContent=message;draw(true)}
 }
 const error='Video could not be created. Try another browser or play it here.';
 save.onclick=()=>{
  if(record){cancel(idle);return}
  if(movie){download(movie,'Ring-Studio-creation.'+(movie.type.includes('mp4')?'mp4':'webm'));return}
  try{
   pause();t=0;draw();
   stream=film.captureStream(24);
   const data=[],encoder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3500000});
   record=encoder;
   encoder.ondataavailable=e=>{if(record===encoder&&e.data.size)data.push(e.data)};
   encoder.onerror=()=>{if(record===encoder)cancel(error)};
   encoder.onstop=()=>{
    if(record!==encoder||dead)return;
    record=null;stopCapture();
    if(data.length)movie=new Blob(data,{type:encoder.mimeType||mime});
    lock(false);status.textContent=movie?'Ready · '+(movie.size/1e6).toFixed(1)+' MB · '+(movie.type.includes('mp4')?'MP4':'WebM'):error
   };
   encoder.start();lock(true);status.textContent='Creating video… Keep this window open.';run()
  }catch{cancel(error)}
 };
 function hide(){if(document.hidden){if(record)cancel('Export stopped. Start again when ready.');else pause()}}
 document.addEventListener('visibilitychange',hide);
 disposeGuide=()=>{dead=true;clearTimeout(settle);cancel();movie=null;document.removeEventListener('visibilitychange',hide)};
 draw(true);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)run()
}
