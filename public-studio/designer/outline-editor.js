// Local reference editor shared by Client, Designer and the jewellery studio.
// Decoded photographs have only a session lifetime. Never put them in a URL.
(()=>{
'use strict';
const M=window.OutlineModel;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const names={yellow:'Yellow gold',rose:'Rose gold',silver:'925 silver',white:'White gold',claw:'Claws',bezel:'Bezel',half:'Half bezel',fitted:'3D band',trace:'Outline',
 front:'Front',side:'Side',turn:'3D',photo:'Photo',compare:'Compare',shape:'Shape',stones:'Stones',metal:'Metal',depth:'Depth',
 crop:'Crop',add:'Restore',erase:'Erase',move:'Move',stone:'Add stone',raise:'Raise',lower:'Lower',clear:'Smooth'};
const cap=k=>names[k]||k[0].toUpperCase()+k.slice(1);
const control=(id,text,cls='')=>`<button type="button" data-act="${id}" class="${cls}">${text}</button>`;
const buttons=(id,list,chosen,extra='')=>`<div class="olLine ${extra}">`+list.map(k=>`<button type="button" data-act="${id}" data-value="${k}" aria-pressed="${chosen===k}">${cap(k)}</button>`).join('')+'</div>';
function slider(id,name,value,min,max,step=.1,unit=' mm'){
 value=+clamp(value,min,max).toFixed(2);
 return `<label class="olRange"><span>${name}</span><output>${value}${unit}</output><input type="range" data-var="${id}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`
}
function select(id,label,list,value){
 return `<label class="olSelect">${label}<select data-var="${id}">${list.map(k=>`<option value="${k}" ${value===k?'selected':''}>${cap(k)}</option>`).join('')}</select></label>`
}
function choose(done,projects=false){
 const file=document.createElement('input');
 file.setAttribute('type','file');file.accept=projects?'image/*,.json':'image/*';file.hidden=true;
 file.onchange=()=>{const item=file.files[0];file.remove();if(item)done(item)};
 file.oncancel=()=>file.remove();
 (Array.from(document.querySelectorAll('dialog[open]')).at(-1)||document.body).append(file);
 file.click()
}
async function decode(file){
 if(file.size>25*1024*1024||!/^image\/(jpeg|png|heic|heif|avif|webp|bmp)$/i.test(file.type))throw Error('Choose a JPEG, PNG or WebP photo under 25 MB.');
 const url=URL.createObjectURL(file),image=new Image();
 try{
  image.src=url;await image.decode();
  if(Math.min(image.naturalWidth,image.naturalHeight)<40)throw Error();
  // Keep a bounded local copy for crop changes and the comparison slider.
  const k=Math.min(1,2048/Math.max(image.naturalWidth,image.naturalHeight));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(image.naturalWidth*k);canvas.height=Math.round(image.naturalHeight*k);
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  return canvas
 }catch{throw Error('The image could not be read. Try a larger JPEG or PNG.')}
 finally{URL.revokeObjectURL(url)}
}
function download(blob,name){
 const link=document.createElement('a');
 link.download='Ring-Studio-'+name;link.href=URL.createObjectURL(blob);
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function shell(){
 const dialog=document.createElement('dialog');
 dialog.className='olDialog';dialog.setAttribute('aria-label','Photo to 3D');
 dialog.innerHTML=`<div class="olTitle"><div><span>RING STUDIO</span><strong>Photo to 3D</strong></div>
  <div>${control('undo','Undo')}${control('redo','Redo')}<button type="button" data-act="close" aria-label="Close photo editor">×</button></div></div>
 <div class="olMain">
  <section class="olStage" data-light="softbox">
   <div class="olModes"></div>
   <div class="olSpace"><canvas aria-label="Drag to rotate your jewellery" tabindex="0"></canvas>
    <div class="olCompare" hidden><span>Photo</span><span>3D</span>
    <input type="range" min="0" max="100" value="50" aria-label="Slide to compare the photo with the model"></div></div>
   <div class="olViews"></div>
  </section>
  <div class="olPanel">
   <div class="olTabs"></div><div class="olControls"></div>
   <p class="olStatus" role="status"></p>
   <div class="olBottom">${control('export','Export')}${control('save','Save editable design','olPrimary')}<button type="button" data-act="ringPreview" class="olPrimary" hidden>Edit as ring</button></div>
  </div>
 </div>`;
 document.body.append(dialog);dialog.showModal();
 return dialog
}
// Sample the visible face once, in the stone's own axes. This texture
// is kept outside the project, including its undo and export data.
function sampleFace(image,box,s){
 const g=s.gems.find(a=>a.sample);
 if(!g)return;
 const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
 const tile=document.createElement('canvas');
 const w=tile.width=Math.round(320*g.width/g.length),h=tile.height=320;
 const q=tile.getContext('2d');
 q.translate(w/2,h/2);q.scale(w/g.width,h/g.length);q.rotate(-g.angle*Math.PI/180);
 q.drawImage(image,box.x*iw,box.y*ih,box.w*iw,box.h*ih,-g.x,-g.y,s.w,s.h);
 return {shape:g.shape,color:g.color,texture:q.getImageData(0,0,w,h)}
}
// A fitted outline traces two separate ends. The ring editor instead needs
// a continuous profile. Join the ends behind the centre, preserve the two
// measured shoulders, and leave the unobserved back of the band neutral.
function ringFit(s){
 if(s?.type!=='ring'||!s.band||s.gems.length!==1||!window.collectionModel)return;
 const [l,r,yl,yr,top,breadth,dir]=s.band,g=s.gems[0],k=s.unit;
 const mm=v=>+v.toFixed(2),width=mm(breadth*k),thickness=mm(s.depth);
 const diameter=mm((r-l)*k-2*thickness),R=(diameter+thickness)/2;
 const mid=(yl+yr)/2,dx=(g.x-(l+r)/2)*k;
 if(R<=0||Math.abs(dx)>.23*R||Math.abs(g.y-mid)*k>.65*R||g.lift<0||g.lift>3)return;
 const roll=Math.atan2(yr-yl,r-l);
 const elev=-Math.asin(clamp(((mid-top)*k-width*.5)/(.84*R),.035,.57));
 const v=g.setting==='claw'?1:0;
 const stone={shape:g.shape,width:mm(g.width*k),length:mm(g.length*k),color:g.color,
  angle:mm((g.angle-roll*180/Math.PI+360)%360),mountScale:.92,rise:g.lift};
 if(g.edge)stone.edge=g.edge;
 const base={...M.config(s),bare:false,gems:[stone],diameter,width,thickness,profile:s.round<.25?'flat':'round'};
 if(g.setting==='half')base.setting='half';
 if(!window.collectionModel({c:base,variant:v}))return;
 const seat=window.gemMounts(base,v)[0];
 // Project the stone centre and each shoulder from photo to band axes.
 const unproject=(x,y,z)=>((mid-y)*k+x*Math.sin(roll)-z*Math.sin(elev))/Math.cos(elev);
 const centre=unproject(dx,g.y,seat.z),anchor=Math.asin(dx/seat.z);
 stone.offset=mm(anchor*(diameter/2+thickness));
 function side(sign){
  const arm=sign>0?10:7;
  const nodes=[[0,centre]];
  if(dir){
   const tip=-sign*dir;
   const reach=clamp(stone.width*.48/R,.17,.41);
   const peak=centre+tip*(stone.length*(tip>0?.355:.525));
   nodes.push([reach*.33,peak],[reach*.78,centre+(peak-centre)*(tip>0?.67:.88)])
  }
  for(const [q,i] of [[.45,2],[.55,1],[.75,0],[.94,-1]]){
   const a=Math.asin(q)-sign*anchor;
   if(a<nodes.at(-1)[0]+.055)continue;
   const y=i<0?(sign>0?yr:yl):s.band[arm+i]-breadth*.53;
   nodes.push([a,unproject(sign*q*R,y,R*Math.sqrt(1-q*q))])
  }
  nodes.push([Math.PI/2-sign*anchor,0],[Math.PI,0]);
  return a=>{
   const i=nodes.findIndex(n=>n[0]>=a);
   if(i<=0)return i===0?centre:0;
   const [x,y]=nodes[i-1],[end,z]=nodes[i];
   const t=(a-x)/(end-x);
   return y+(z-y)*t
  }
 }
 const left=side(-1),right=side(1);
 const angle=(i,n)=>Math.atan2(Math.sin(2*Math.PI*i/n-anchor),Math.cos(2*Math.PI*i/n-anchor));
 base.nestCurve=Array.from({length:128},(_,i)=>{
  const a=angle(i,128);return +(a<0?left(-a):right(a)).toFixed(3)
 });
 // Smooth the measured stations in angle space to remove pixel-scale
 // kinks without swapping which shoulder approaches the stone tip.
 for(let pass=0;pass<2;pass++){
  base.nestCurve=base.nestCurve.map((v,i,a)=>+((a[(i+126)%128]+4*a[(i+127)%128]+6*v+4*a[(i+1)%128]+a[(i+2)%128])/16).toFixed(3))
 }
 base.widthCurve=Array.from({length:32},(_,i)=>{
  const t=clamp(Math.abs(angle(i,32))/.97,0,1);
  return +(.72+.28*t*t*(3-2*t)).toFixed(3)
 });
 const clean=window.collectionModel({c:base,variant:v});
 if(!clean||window.seatConcerns?.(clean.c,v)?.length)return;
 return {cfg:clean.c,v,pose:{az:0,elev,roll}}
}
function open(opts={}){
 let {file,image,box=M.full,type='ring'}=opts;
 const d=shell(),$=q=>d.querySelector(q),btn=k=>$('button[data-act="'+k+'"]');
 if(opts.demo){
  $('.olTitle strong').textContent='Photo to 3D';
  $('.olTitle span').textContent='SAMPLE';
  d.classList.add('olDemo')
 }
 const space=$('.olSpace'),canvas=$('canvas'),ctx=canvas.getContext('2d'),compare=$('.olCompare'),split=$('.olCompare input');
 const stage=$('.olStage'),controls=$('.olControls'),status=$('.olStatus');
 const draw=document.createElement('canvas'),outline=document.createElement('canvas');
 let s,src,suspect=false,sensitivity=0,tab='shape',view='turn',tool='',brush=6,index=0;
 let sample,fit,useFacets=true;
 let body,heads,frame=0,settle=0,dirty=false,active,dragBox,mouse,renderError=false;
 let az=.18,elev=.09,zoom=1;
 const scenes=window.ringLights;
 let light=scenes.find(scene=>scene.mode===window.ringLight.mode)||scenes[0];
 const undo=[],redo=[],clearMesh=()=>{body=null;heads=null};
 const b=()=>M.bounds(s),span=()=>s.band?s.band[1]-s.band[0]:b().size,len=()=>span()*s.unit;
 const pose=()=>{az=s.band?0:.18;elev=s.band?0:.09;zoom=1};
 const isBrush=()=>['raise','lower','add','erase','clear'].includes(tool);
 function say(message=''){status.textContent=message}
 function axes(){
  const scale=Math.min(canvas.width/s.w,canvas.height/s.h)*.96;
  return {scale,x:(canvas.width-scale*s.w)/2,y:(canvas.height-scale*s.h)/2}
 }
 function stamp(){
  return {s:structuredClone(s),src,box,sensitivity,suspect,index,sample,fit,useFacets}
 }
 function record(){
  undo.push(stamp());if(undo.length>12)undo.shift();
  redo.length=0;dirty=true;historyButtons()
 }
 function historyButtons(){
  btn('undo').disabled=!undo.length;btn('redo').disabled=!redo.length
 }
 function restore(from,to){
  if(!from.length)return;
  to.push(stamp());({s,src,box,sensitivity,suspect,index,sample,fit,useFacets}=from.pop());
  tool='';active=null;dragBox=null;dirty=true;clearMesh();say();update()
 }
 function ringMeshes(){
  body??=M.surface(s);
  heads??=M.heads(s,false,useFacets?sample:null);
  return body.concat(heads)
 }
 function lighting(){
  return window.ringLight.mode===light.mode?window.ringLight:light
 }
 function render(target,quick,locked){
  const options={meshes:ringMeshes(),orthographic:true,quick,light:lighting(),roll:0};
  if(locked){
   const scale=Math.min(target.width/s.w,target.height/s.h)*.96;
   Object.assign(options,{az:0,elev:0,camera:{x:.5,y:.5,scale:scale/s.unit/target.width}})
  }else Object.assign(options,{az,elev,zoom:zoom*.95});
  window.drawRing(target,M.config(s),0,options)
 }
 function drawSource(){
  const {x,y,scale}=axes(),w=s.w*scale,h=s.h*scale;
  if(image){
   const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
   ctx.drawImage(image,iw*box.x,ih*box.y,iw*box.w,ih*box.h,x,y,w,h)
  }
 }
 function guide(){
  const {x,y,scale}=axes();
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  if(isBrush()||view==='photo'&&!s.band&&tool!=='crop'&&tab==='shape'){
   outline.width=s.w;outline.height=s.h;
   const gc=outline.getContext('2d'),pix=gc.createImageData(s.w,s.h);
   for(let i=0;i<s.mask.length;i++){
    const a=i*4,edge=s.mask[i]&&(!s.mask[i+1]||!s.mask[i-1]||!s.mask[i-s.w]||!s.mask[i+s.w]);
    if(edge)pix.data.set([98,255,212,254],a);
    else if(!s.mask[i])pix.data.set([7,28,24,147],a);
    else if(s.height[i]&&isBrush())pix.data.set(s.height[i]>0?[255,193,102,115]:[82,155,255,145],a)
   }
   gc.putImageData(pix,0,0);
   ctx.drawImage(outline,0,0);
  }
  ctx.lineWidth=1.3;
  if(['move','stone'].includes(tool))s.gems.forEach((g,i)=>{
   ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.angle*Math.PI/180);
   ctx.strokeStyle=i===index?'#5affdb':'#fff';
   ctx.shadowColor='#000';ctx.shadowBlur=3;ctx.beginPath();
   for(let j=0;j<=96;j++){
    const [x,y]=window.stoneOutline(g,j*Math.PI/48);
    ctx.lineTo(x*g.width/2,-y*g.length/2)
   }
   ctx.closePath();ctx.stroke();ctx.restore()
  });
  if(dragBox){
   const {x,y,w,h}=dragBox;
   ctx.strokeStyle='#fff';ctx.shadowBlur=4;ctx.shadowColor='black';ctx.strokeRect(x,y,w,h);
   ctx.fillStyle='#7affe631';ctx.fillRect(x,y,w,h)
  }
  if(mouse&&isBrush()){
   ctx.strokeStyle='white';ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.beginPath();ctx.arc(mouse.x,mouse.y,brush,0,Math.PI*2);ctx.stroke()
  }
  ctx.restore()
 }
 function paint(quick=false){
  if(!s||!d.open||!space.clientWidth||!space.clientHeight)return;
  const W=space.clientWidth,H=space.clientHeight;
  const mult=Math.min(window.devicePixelRatio||1.5,Math.sqrt(890000/(W*H)),1350/Math.max(W,H));
  const w=Math.max(2,Math.round(mult*W)),h=Math.max(2,Math.round(mult*H));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.clearRect(0,0,w,h);
  const photo=view==='photo'&&image,locked=view!=='turn'||tool;
  canvas.style.cursor=tool?'crosshair':photo?'default':'grab';
  if(photo||view==='compare')drawSource();
  if(!photo){
   const k=quick?Math.min(1,430/Math.max(w,h)):1;
   const a=Math.round(k*w),z=Math.round(k*h);
   if(draw.width!==a||draw.height!==z){draw.width=a;draw.height=z}
   try{
    render(draw,quick,locked);
    if(renderError){renderError=false;say()}
    if(view==='compare'){
     const sx=w*split.value/100;
     ctx.save();ctx.beginPath();ctx.rect(sx,0,w,h);ctx.clip();ctx.clearRect(0,0,w,h);ctx.drawImage(draw,0,0,w,h);ctx.restore();
     ctx.fillStyle='#fff';ctx.fillRect(sx-1.5,0,3,h)
    }else ctx.drawImage(draw,0,0,w,h)
   }catch(e){
    renderError=true;say(e.message||'Check the outline and try again.');
    if(image){view='photo';display();drawSource()}
   }
  }
  if(tool||photo)guide()
 }
 function schedule(quick=false){
  cancelAnimationFrame(frame);clearTimeout(settle);
  frame=requestAnimationFrame(()=>paint(quick));
  if(quick)settle=setTimeout(()=>schedule(),170)
 }
 function editable(){
  if(!opts.onDesign||!s?.band)return;
  try{return ringFit(s)}catch{return}
 }
 function refreshBridge(){
  if(!opts.onDesign)return;
  const ready=!!editable();
  btn('ringPreview').hidden=!ready;
  btn('save').classList.toggle('olPrimary',!ready);
  btn('save').textContent=ready?'Save project':'Save editable design'
 }
 function previewRing(){
  const design=editable();
  if(!design)return;
  const {cfg,v,pose}=design;
  const preview=document.createElement('dialog');
  preview.className='olBridge';
  preview.setAttribute('aria-label','Editable ring preview');
  preview.innerHTML='<h3>Editable ring preview</h3><canvas aria-label="Drag to rotate this approximation"></canvas>'+
   '<p>'+cap(cfg.gems[0].shape)+' · '+cap(cfg.metal)+' · '+cfg.width+' mm band · '+cfg.diameter+' mm inside</p>'+
   '<p>This is an approximation. The shoulders join beneath the stone. Check the size and setting with your jeweller. Save the fitted project separately to keep its exact outline.</p>'+
   '<div>'+control('ringBack','Back')+control('ringUse','Use this ring','olPrimary')+'</div>';
  document.body.append(preview);preview.showModal();
  const spin=window.StudioDisplay.rotate(preview.querySelector('canvas'),{cfg,v},{...pose,zoom:1});
  preview.onclose=()=>{spin.dispose();preview.remove()};
  preview.querySelector('[data-act=ringBack]').onclick=()=>preview.close();
  preview.querySelector('[data-act=ringUse]').onclick=()=>{
   // Only a local comparison canvas travels with the edit. The transferable
   // project contains the validated geometry, never sampled pixels.
   let photo;
   if(image){
    const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
    const w=iw*box.w,h=ih*box.h,scale=Math.min(1,760/Math.max(w,h));
    photo=document.createElement('canvas');
    photo.width=Math.round(w*scale);photo.height=Math.round(h*scale);
    photo.getContext('2d').drawImage(image,iw*box.x,ih*box.y,w,h,0,0,photo.width,photo.height)
   }
   try{
    opts.onDesign(cfg,v,photo,pose);
    preview.close();d.close()
   }catch{preview.close();say('Could not open the ring. Save the fitted project or check the dimensions.')}
  }
 }
 function display(){
  refreshBridge();
  $('.olModes').innerHTML=buttons('view',image?['turn','compare','photo']:['turn','front','side'],view);
  stage.dataset.light=light.mode;
  compare.hidden=view!=='compare';
  const hints={crop:'Draw a box around the whole piece',move:'Drag a stone to position it',stone:'Draw a box over a stone',add:'Brush to restore metal',erase:'Brush to remove metal',raise:'Brush to raise the surface',lower:'Brush to lower the surface',clear:'Brush to smooth the surface'};
  $('.olViews').innerHTML=tool?`<span>${hints[tool]}</span>${control('done','Done')}`:
   view==='compare'?'<span>Slide to compare the front outline</span>':
   view==='photo'?'<span>Reference on this device</span>':
   `${control('light',light.name)}${control('front','Front')}${control('side','Side')}${control('minus','−')}${control('plus','+')}`;
  if(!tool&&view!=='photo'&&view!=='compare'){
   btn('light').setAttribute('aria-label',light.name+' lighting. Switch to '+scenes[(scenes.indexOf(light)+1)%scenes.length].name);
   btn('plus').setAttribute('aria-label','Zoom in');btn('minus').setAttribute('aria-label','Zoom out')
  }
  canvas.setAttribute('aria-label',hints[tool]||'Drag to turn the model or use the arrow keys');
  $('.olTabs').innerHTML=buttons('tab',['shape','stones','metal','depth'],tab);historyButtons()
 }

 const brushSize=()=>slider('brush','Brush radius',brush,1,30,1,' px');
 function options(){
  const g=s.gems[index],total=s.gems.length;
  if(tab==='shape'){
   const fitChoice=fit?buttons('body',['fitted','trace'],s.band?'fitted':'trace'):'';
   if(s.band){
    controls.innerHTML=`<h3>${s.band[6]?'Bypass ring':'Fitted ring'}</h3>
    <p>${s.gems[0]?cap(s.gems[0].shape)+' centre. ':''}The back and thickness are estimated. Rotate to check the fit.</p>
    ${fitChoice}
    ${slider('breadth','Band width',s.band[5]*s.unit,.5,Math.min(s.w*.48*s.unit,Math.max(5,s.band[5]*s.unit)),.05)}
    ${slider('depth','Band thickness',s.depth,.4,Math.max(4,s.depth),.05)}
    <div class="olMeasure"><label>Outside width (mm)<input type="number" inputmode="decimal" min="5" max="80" step=".1" data-var="measure" value="${+len().toFixed(2)}"></label><span>${s.calibrated?'Scale set':'Estimated scale'}</span></div>
    <div class="olLine">${image?control('toolCrop','Crop')+control('reset','Reset from photo'):''}${control('new','Open another')}</div>`;
    return
   }
   controls.innerHTML=`${opts.demo?'<div class="olStart">'+control('new','Choose photo or project','olPrimary')+'<p>Try this sample pendant or choose a photo from your device. Use a front view on a plain background.</p></div>':''}<h3>Follow the outline</h3>${fitChoice}
    ${src?`<p>${suspect?'The background is busy. Crop closer and use the brushes to correct the outline.':'Check the traced edge against your photo. Restore missing areas or erase the background.'}</p>`:'<p>Brush the front of the piece to change its shape.</p>'}
    ${buttons('tool',image?['crop','add','erase']:['add','erase'],tool)}
    ${isBrush()?brushSize():''}
    ${src?slider('edge','Background removal',sensitivity,-38,68,1,''):''}
    <div class="olMeasure"><label>Longest side <small>mm</small><input type="number" inputmode="decimal" min=".5" step=".1" data-var="measure" value="${+len().toFixed(2)}"></label><span>${s.calibrated?'Scale set':'Estimated scale'}</span></div>
    <p>Measure across the entire outline, including both pieces if shown. Depth is separate.</p>
    <div class="olLine">${image?control('reset','Reset from photo'):''}${opts.demo?'':control('new','Open another')}</div>`
  }else if(tab==='stones'){
   controls.innerHTML=`<h3>${total?total===1?'One stone':total+' stones':'Place your stones'}</h3>
    <p>${total?'Check each stone, its colour and its cut. Choose Move to drag it into place.':'Add a stone by drawing over its position. Leave this empty for plain metal.'}</p>
    <div class="olLine">${control('stone','+ Add stone')}${g?control('move','Move')+control('remove','Remove'):''}</div>
    ${total?`<div class="olChips">${s.gems.map((a,i)=>`<button type="button" data-act="gem" data-value="${i}" aria-label="Stone ${i+1}" aria-pressed="${index===i}"><i style="--t:${a.color}"></i>${i+1}</button>`).join('')}</div>`:''}
    ${g?`<div class="olChips olPalette">${M.colours.map((value,i)=>`<button type="button" data-act="colour" data-value="${value}" aria-label="${['Blue','Clear','Red','Green','Purple','Yellow','Aqua','Pink'][i]}" aria-pressed="${value===g.color}"><i style="--t:${value}"></i></button>`).join('')}<input type="color" data-var="custom" aria-label="Custom colour" value="${g.color}"></div>
     ${sample&&g.sample&&g.shape===sample.shape&&g.color===sample.color?'<div class="olLine">'+control('facets',useFacets?'Use simulated facets':'Use photo facets')+'</div>':''}
     ${select('shape','Cut',M.cuts,g.shape)}${buttons('setting',['bezel','half','claw'],g.setting)}
     ${slider('width',g.shape==='round'&&!g.edge?'Diameter':'Width',g.width*s.unit,s.unit,Math.min(512*s.unit,Math.max(18,g.width*s.unit)),.05)}
     ${g.shape==='round'&&!g.edge?'':slider('length','Length',g.length*s.unit,s.unit,Math.min(512*s.unit,Math.max(22,g.length*s.unit)),.05)}
     ${slider('angle','Rotation',g.angle,-180,180,1,'°')}
     ${slider('lift','Setting height',g.lift,-3,5,.05)}`:''}`;
   btn('stone').disabled=total>=M.limits
  }else if(tab==='metal'){
   controls.innerHTML=`<h3>Metal & finish</h3>
    <div class="olMetals">${M.metals.map((k,i)=>`<button type="button" data-act="metal" data-value="${k}" aria-pressed="${k===s.metal}"><i style="--t:${['#e0b965','#c98568','#c6ccd1','#d4d0c8'][i]}"></i>${cap(k)}</button>`).join('')}</div>
    ${s.metal!=='silver'?buttons('karat',['9K','14K','18K','22K'],s.karat+'K'):''}
    ${select('finish','Surface',M.finishes,s.finish)}
    <p>Tap the lighting button to compare studio, sunlight and indoor reflections.</p>`
  }else if(tab==='depth'){
   if(s.band){
    controls.innerHTML=`<h3>Band profile</h3>
     ${slider('depth','Band thickness',s.depth,.4,Math.max(4,s.depth),.05)}
     ${slider('round','Edge rounding',s.round*100,0,100,1,'%')}
     <p>Switch to Outline under Shape to sculpt a flat relief or fit it to a side photo.</p>`;
    return
   }
   controls.innerHTML=`<h3>Shape the surface</h3>
    ${slider('depth','Body depth',s.depth,.2,Math.max(12,s.depth),.05)}
    ${slider('round','Edge rounding',s.round*100,0,100,1,'%')}
    ${buttons('tool',['raise','lower','clear'],tool)}
    ${isBrush()?brushSize():''}
    <p>Brush the front to build up or lower individual areas. The back is estimated.</p>
    <div class="olLine">${control('profile',s.profile?'Replace side view':'Add side view')}${s.profile?control('flat','Remove'):''}</div>
    <p>${s.profile?'Depth follows the visible widths of the side view. Adjust depth above to refine it.':'Use the same piece upright, turned a quarter turn, on a plain surface. A side view guides thickness along its height.'}</p>`
  }else if(tab==='export'){
   controls.innerHTML=`<h3>Keep your design</h3>
    <p>Save the editable design as JSON. Open it with the same photo button to keep editing. Reopened projects use simulated facets. The photo stays out of the file.</p>
    <div class="olExports">${control('png','Download high-resolution PNG')}${control('obj','Download 3D mesh · OBJ')}</div>
    <p>OBJ separates the body, settings and stones for editing in a 3D app. It uses millimetres. Check dimensions, joints and clearances before making the piece.</p>`
  }
 }
 function update(){
  display();options();schedule()
 }
 function mode(key){
  tool='';active=null;dragBox=null;view=key==='side'||key==='front'?'turn':key;
  if(key==='side'||key==='front'||key==='turn'){
   pose();if(key!=='turn'){az=key==='side'?Math.PI/2:0;elev=0}
  }
  display();schedule()
 }
 function edit(key){
  tool=key;view=image&&key!=='raise'&&key!=='lower'&&key!=='clear'?'photo':'turn';
  if(view==='turn'){az=elev=0;zoom=1}
  update()
 }
 function scan(rect,result=M.fromPhoto(image,rect,type)){
  ({src,model:s,suspect}=result);box=rect;index=0;tab='shape';sensitivity=0;tool='';
  sample=sampleFace(image,rect,s);useFacets=true;fit=s.band?.slice();
  clearMesh();view=suspect||result.empty?'photo':'turn';pose();
  say(result.empty?'No clear outline yet. Crop closer or try a plain background.':'');
  if(result.empty)tool='crop';
  if(opts.demo&&rect===M.full)view='compare';
  update()
 }
 function applySide(){
  choose(async f=>{
   try{
    const side=await decode(f);
    if(!d.open)return;
    const {ratio,profile}=M.sideProfile(window.PhotoRegions.pixelsFrom(side,M.full,320));
    const depth=ratio*b().height*s.unit;
    if(depth<.2||depth>60)throw Error('Check scale and use a closer, upright side view.');
    record();s.profile=profile;s.depth=+depth.toFixed(2);
    clearMesh();mode('side');options();say('Side view applied. Check the estimated depth.')
   }catch(e){say(e.message)}
  })
 }
 function save(kind){
  try{
   const meshes=ringMeshes();
   if(kind==='save'){
    const project=M.write(s);M.read(project);
    download(new Blob([project],{type:'application/json'}),'outline.json');
    dirty=false;say('Open the JSON file with the photo button to edit again.')
   }
   if(kind==='obj'){
    download(new Blob(M.obj(s,meshes),{type:'text/plain'}),'outline.obj');
    say('OBJ uses separate groups. The editable project is saved separately.')
   }
   if(kind==='png'){
    const pic=document.createElement('canvas');pic.width=1800;pic.height=1800;
    window.drawRing(pic,M.config(s),0,{meshes,orthographic:true,az,elev,roll:0,zoom:.94,light:lighting()});
    pic.toBlob(blob=>{
     if(blob)download(blob,'outline.png');else say('Could not create the image.')
     pic.width=pic.height=1
    })
   }
  }catch(e){say(e.message||'Please check the model before saving.')}
 }
 function safeExit(){
  return !dirty||confirm('Leave without saving your latest changes?')
 }
 function action(k,v){
  if(k==='close'){if(safeExit())d.close();return}
  if(k==='new'){
   choose(file=>{if(safeExit()){d.close();open({file,type,onDesign:opts.onDesign})}},true);return
  }
  if(!s)return;
  say();
  if(['obj','png','save'].includes(k)){save(k);return}
  if(k==='ringPreview')return previewRing();
  if(k==='undo')return restore(undo,redo);
  if(k==='redo')return restore(redo,undo);
  if(k==='reset'){record();scan(type==='ring'&&window.OutlineBand?.panel(image)||M.full);return}
  if(k==='toolCrop'){edit('crop');return}
  if(k==='body'){
   if((v==='fitted')===!!s.band)return;
   record();
   if(s.band)fit=s.band.slice();
   s.band=v==='fitted'?fit.slice():undefined;
   if(s.band)s.profile=null;
   clearMesh();mode('turn');options();return
  }
  if(k==='facets'){useFacets=!useFacets;heads=null;mode('turn');options();return}
  if(k==='profile'){applySide();return}
  if(k==='view'||k==='front'||k==='side'||k==='done'){
   mode(k==='view'?v:k==='done'?'turn':k);options();return
  }
  if(k==='light'){
   light=scenes[(scenes.indexOf(light)+1)%scenes.length];
   window.StudioDisplay?.setLight(light.mode,light.angle);
   display();schedule();return
  }
  if(k==='plus'||k==='minus'){zoom=clamp(zoom*(k==='plus'?1.2:1/1.2),.6,3);schedule();return}
  if(k==='tab'||k==='export'){
   if(tool||view==='photo'||view==='compare')mode('turn');
   tab=k==='export'?'export':v;controls.scrollTop=0;update();return
  }
  if(k==='tool'||k==='move'||k==='stone'){edit(v||k);return}
  if(k==='gem'){index=Number(v);edit('move');return}
  const g=s.gems[index];
  record();
  if(k==='remove'){body=null;s.gems.splice(index,1);index=Math.max(0,index-1);tool=''}
  if(k==='metal')s.metal=v;
  if(k==='karat')s.karat=parseInt(v);
  if(k==='setting')g.setting=v;
  if(k==='colour')g.color=v;
  if(k==='flat'){s.profile=null;body=null}
  heads=null;if(view==='photo')mode('turn');update()
 }
 let previous=null;
 function input(el,complete){
  const key=el.dataset.var,g=s.gems[index],v=el.value,n=Number(v);
  if(!key||!s)return;
  if(key==='brush'){brush=n;el.previousElementSibling.textContent=n+' px';schedule();return}
  if(key==='measure'&&!complete)return;
  if(key==='measure'&&el.value.trim()===''){el.value=+len().toFixed(2);return}
  if(key==='measure'&&(!b().n||n<.5||!Number.isFinite(n)||n/span()>319/Math.max(s.w,s.h)||s.band&&(n<5||n>80))){
   say('Enter the length of the visible piece in mm. Crop closer if needed.');el.value=+len().toFixed(2);return
  }
  if(previous!==el){record();previous=el}
  if(complete)previous=null;
  if(el.type==='range')el.previousElementSibling.textContent=+n.toFixed(2)+el.dataset.unit;
  if(key==='measure'){
   const next=n/span();
   if(s.profile||s.band)s.depth=clamp(s.depth*next/s.unit,s.band?.4:.2,60);
   s.unit=next;s.calibrated=true;clearMesh();options()
  }else if(key==='breadth'){
   s.band[5]=clamp(n/s.unit,1,s.w*.48)
  }else if(key==='edge'){
   sensitivity=n;const cut=M.segment(src,n);
   s.mask=cut.mask;suspect=cut.suspect;body=null;view='photo';tool='';display();
   say('Check stones after tracing. Undo restores the previous outline.');
   if(complete)options()
  }else if(key==='custom')g.color=v;
  else if(key==='finish')s.finish=v;
  else if(key==='depth'||key==='round'){s[key]=key==='round'?n/100:n;body=null}
  else if(key==='shape'){
   if(v!==g.shape){
    g.shape=v;delete g.edge;
    if(v==='round')g.length=g.width;
    else if(['pear','oval','marquise','emerald'].includes(v)&&g.width===g.length)g.length=Math.min(512,g.width*1.35)
   }
   if(complete)options()
  }
  else if(key==='angle'||key==='lift')g[key]=n;
  else if(key==='width'||key==='length'){
   g[key]=clamp(n/s.unit,1,512);
   if(g.shape==='round'&&!g.edge)g.length=g.width=g[key]
  }
  if(s.band)body=null;
  heads=null;
  if(key!=='edge'&&view==='photo')mode('turn');
  if(complete&&key==='custom')options();
  if(complete)refreshBridge();
  schedule(!complete)
 }


 function point(e){
  const r=canvas.getBoundingClientRect(),{scale,x,y}=axes();
  return {x:clamp(((e.clientX-r.left)*canvas.width/r.width-x)/scale,0,s.w),y:clamp(((e.clientY-r.top)*canvas.height/r.height-y)/scale,0,s.h)}
 }
 function dab(x,y){
  const {w,h,height,mask}=s;
  for(let a=Math.max(0,Math.floor(y-brush));a<Math.min(y+brush,h);a++)for(let b=Math.max(0,Math.floor(x-brush));b<Math.min(x+brush,w);b++){
   const i=a*w+b,fall=1-((b+.5-x)**2+(a+.5-y)**2)/(brush*brush);
   if(fall<0)continue;
   if(tool==='add'||tool==='erase'){
    mask[i]=+(tool==='add');if(!mask[i])height[i]=0
   }else if(mask[i]){
    if(tool==='clear')height[i]*=1-fall;
    else height[i]=clamp(height[i]+(tool==='raise'?.085:-.085)*fall*fall,-.449,1)
   }
  }
  clearMesh()
 }
 canvas.onpointerdown=e=>{
  if(!s||active||(!tool&&view!=='turn')||e.button!==0)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  const p=point(e);
  active={id:e.pointerId,p,last:p,x:e.clientX,y:e.clientY,az,elev};
  if(isBrush()){record();mouse=p;dab(p.x,p.y);schedule(true)}
  if(tool==='move'&&s.gems.length){
   const dist=g=>Math.hypot(p.x-g.x,p.y-g.y);
   const i=s.gems.reduce((a,g,i)=>dist(g)<dist(s.gems[a])?i:a,0);
   if(dist(s.gems[i])>Math.max(7,s.gems[i].length*.65)){active=null;return}
   index=i;
   active.g={...s.gems[index]};options();schedule(true)
  }
 };
 canvas.onpointermove=e=>{
  if(!active||active.id!==e.pointerId)return;
  const p=point(e),from=active.p;
  if(!tool){
   az=active.az+(e.clientX-active.x)*.012;
   elev=active.elev-(e.clientY-active.y)*.012
  }else if(tool==='move'&&active.g){
   if(!active.changed){record();active.changed=true}
   s.gems[index].x=clamp(active.g.x+p.x-from.x,0,s.w);
   s.gems[index].y=clamp(active.g.y+p.y-from.y,0,s.h);if(s.band)body=null;heads=null
  }else if(isBrush()){
   mouse=p;
   const {x,y}=active.last,dx=p.x-x,dy=p.y-y;
   const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(brush*.4)));
   for(let i=1;i<=steps;i++)dab(x+dx*i/steps,y+dy*i/steps);
   active.last=p
  }else dragBox={x:Math.min(p.x,from.x),y:Math.min(p.y,from.y),w:Math.abs(p.x-from.x),h:Math.abs(p.y-from.y)};
  schedule(true)
 };
 function end(e){
  if(!active||active.id!==e.pointerId)return;
  if(active.changed&&s.band)refreshBridge();
  const r=dragBox;
  mouse=active=dragBox=null;
  if(e.type!=='pointercancel'&&r){
   if(tool==='crop'){
    if(Math.min(r.w,r.h)<12)say('Draw a larger box around the piece.');
    else{
     record();
     try{scan({x:box.x+r.x*box.w/s.w,y:box.y+r.y*box.h/s.h,w:box.w*r.w/s.w,h:box.h*r.h/s.h})}
     catch{say('Choose a wider crop.')}
    }
   }else if(tool==='stone'&&s.gems.length<M.limits){
    if(Math.min(r.w,r.h)<3)say('Draw around the entire stone.');
    else{
     record();
     const x=r.x+r.w/2,y=r.y+r.h/2;
     const samples=[];
     if(src)for(let j=Math.floor(r.y+.2*r.h);j<r.y+.8*r.h;j++)for(let k=Math.floor(r.x+.2*r.w);k<r.x+.8*r.w;k++)samples.push(j*s.w+k);
     const color=src?window.PhotoRegions.colorOf(src,{pixels:samples}):M.colours[1];
     const length=Math.max(r.w,r.h),width=Math.min(r.w,r.h);
     s.gems.push({x,y,width,length,shape:width>.91*length?'round':'oval',angle:r.w>r.h?90:0,lift:0,setting:'bezel',color});
     index=s.gems.length-1;clearMesh();mode('turn');options()
    }
   }
  }
  if(isBrush()&&tab==='shape'){
   const el=controls.querySelector('[data-var="measure"]');if(el)el.value=+len().toFixed(2)
  }
  schedule()
 }
 canvas.onpointerup=end;canvas.onpointercancel=end;
 canvas.onkeydown=e=>{
  if(!s||!/^Arrow/.test(e.key))return;
  e.preventDefault();view='turn';tool='';
  az+=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*.16;
  elev+=(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)*.16;display();schedule()
 };
 d.onclick=e=>{
  const el=e.target.closest('button');
  if(el&&!el.disabled)action(el.dataset.act,el.dataset.value)
 };
 controls.oninput=e=>input(e.target,false);
 controls.onchange=e=>input(e.target,true);
 split.oninput=()=>schedule(true);
 const resize=new ResizeObserver(()=>schedule());resize.observe(space);
 const close=()=>{resize.disconnect();cancelAnimationFrame(frame);clearTimeout(settle);undo.length=redo.length=0;clearMesh();canvas.width=draw.width=outline.width=1;image=s=src=sample=null;window.clearFaces?.();d.remove()};
 d.oncancel=e=>{if(!safeExit())e.preventDefault()};
 d.onclose=close;
 btn('save').disabled=btn('export').disabled=true;historyButtons();
 say('Reading on this device…');
 (async()=>{
  try{
   if(file&&/\.json$/i.test(file.name)){
    if(file.size>320000)throw Error('This project is too large.');
    s=M.read(await file.text());type=s.type;if(!d.open)return;
    fit=s.band?.slice();pose();say('Editable project opened.');update()
   }else{
    if(!image)image=await decode(file);
    if(!d.open)return;
    if(!opts.result&&type==='ring'&&box.w===1&&box.h===1)box=window.OutlineBand?.panel(image)||window.RingPhoto?.photoPanel(image,opts.model?.diameter||17.3)?.box||box;
    scan(box,opts.result)
   }
   btn('save').disabled=btn('export').disabled=false;
  }catch(e){
   say(file&&/\.json$/i.test(file.name)?'Choose an outline project exported by Ring Studio.':e.message||'Choose a clearer photo.');
   controls.innerHTML='<h3>Choose another file</h3>'+control('new','Open photo or project')
  }
 })()
}
function pick(type){choose(file=>open({file,type}),true)}
window.PhotoOutline={open,pick};
})();
