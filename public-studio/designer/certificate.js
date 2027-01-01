// A local keepsake, not an appraisal or a claim of metal authenticity.
function designCertificate(){
 if(invalidPlan())return;
 const item=ownRing(),cfg=item.c,head=item.variant,quote=navigator.onLine?retail(currentSlot(),cfg,head):null;
 show(title(tr('certificate'))+'<div id="edPaper"><canvas width="1440" height="1860" aria-label="Certificate preview"></canvas></div><label>Designed by · optional<input autocomplete="off" id="edArtist" maxlength="52" placeholder="Your name or initials"></label>'+(quote?'<label class="vAllow"><input id="sevenCost" type="checkbox">Include the current workshop estimate</label>':'')+'<p>For this ring only. Your name stays on the image. This is a record of your design.</p><button class="primary edWide" id="edDownload" disabled>'+I('download')+tr('save')+' PNG</button>','vDialog edCertificate');
 const target=$('edPaper').firstChild,p=target.getContext('2d'),art=canvas(1190,750),artist=$('edArtist'),save=$('edDownload');
 const date=new Date().toLocaleDateString('en-GB',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Colombo'});
 const rows=[['Metal',metalName(cfg)+(cfg.inlay?' · '+cfg.inlay.metal+' inlay':'')],
  ['Band',styleName(cfg)+' · '+profileName(cfg)+' · '+finishes[cfg.finish]],
  ['Dimensions','Ø '+cfg.diameter+' mm inside · '+cfg.width+' mm wide · '+cfg.thickness+' mm thick']];
 const plan=metalFor(cfg,head);
 if(plan.ok)rows.push(['Metal needed','Prepare ≈ '+grams(plan.total)+' · Band ≈ '+grams(plan.band)+(plan.hasStones?' · Settings ≈ '+grams(plan.mounting):'')+(cfg.inlay?' · Inlay excluded':'')]);
 if(!cfg.bare){
  rows.push(['Setting',RS.label(cfg,head)]);
  for(const [i,stone] of stoneLabels(cfg,head).entries())rows.push(['Stone '+(i+1),stone])
 }
 if(cfg.engraving)rows.push(['Engraving',engravingLabel(cfg)]);
 function paint(){
  const ink='#412c21',gold='#986c42';
  p.fillStyle='#fffdf9';p.fillRect(0,0,1440,1860);
  p.strokeStyle='#ac855e';p.lineWidth=2;p.strokeRect(42,42,1356,1776);p.lineWidth=1;p.strokeRect(54,54,1332,1752);
  function type(value,x,y,font,align='center',col=ink,max=1190){
   p.fillStyle=col;p.font=font;p.textAlign=align;p.fillText(value,x,y,max)
  }
  type([...shopName.toUpperCase()].join(' '),720,137,'600 26px Arial','center',gold);
  type('Ring design certificate',720,235,'80px Georgia');
  type(artist.value.trim()?'Designed by '+artist.value.trim():shopPlace,720,310,'italic 42px Georgia');
  p.drawImage(art,125,324);
  const price=quote&&$('sevenCost')?.checked&&!expiredRates();
  const lines=price?rows.concat([['Studio estimate',quote.pkg.name+' · '+(quote.unknown?'From ':'')+cash(quote.cost)+(quote.unknown?' · excludes unpriced items':'')]]):rows;
  const gap=Math.min(90,554/lines.length);
  for(const [i,row] of lines.entries()){
   const y=1130+i*gap;p.strokeStyle='#dcd0c3';p.beginPath();p.moveTo(136,y-43);p.lineTo(1304,y-43);p.stroke();
   type(row[0].toUpperCase(),138,y,'600 22px Arial','left',gold,270);
   type(row[1],1300,y,'31px Georgia','right',ink,883)
  }
  type(shopPlace+'    ·    '+date,720,1718,'30px Georgia');
  type('DESIGN PREVIEW     /     FINAL DIMENSIONS AND MATERIALS SUBJECT TO WORKSHOP CONFIRMATION',720,1764,'18px Arial','center',gold)
 }
 paint();
 artist.oninput=paint;if(quote)$('sevenCost').onchange=paint;
 StudioDisplay.exportView(art,{cfg,v:head},viewData[0],{current:()=>target.isConnected}).then(()=>{
  if(!target.isConnected)return;paint();save.disabled=false
 }).catch(fail);
 save.onclick=()=>{paint();target.toBlob(blob=>blob?download(blob,'Ring-Studio-certificate.png'):toast('Image unavailable. Try again.'),'image/png')}
}
function openShowroom(){
 if(invalidPlan())return;
 remember();
 const items=slots.map((s,i)=>({model:s.model,name:slots.length===2?'Ring '+(i?'B':'A'):styleName(s.model.c)}));
 if(versions.length)items.push(...versions.slice(0,6));
 show('<div class="edTheatreHead"><strong>'+esc(shopName)+'</strong><button class="secondary" id="edFull">'+I('expand')+'Full screen</button>'+closeBtn+'</div><canvas tabindex="0" id="edMainLook" aria-label="Turn the ring"></canvas><div class="edShowTitle"><h2 id="edSelection"></h2><p id="edShowSpecs"></p></div><div id="edFilms" '+(items.length<2?'hidden':'')+'>'+items.map((it,i)=>'<button data-film="'+i+'">'+esc(it.name)+'</button>').join('')+'</div><div class="edFinishes"></div><div class="edOrbits"><button id="edTurn">'+I('rotate')+'Rotate</button><button id="edFront">Front</button><button id="edAngle">Angle</button><button id="edSide">Side</button><button id="edUse" class="primary">'+I('check')+'Use this design</button></div>','edTheatre');
 const full=$('edFull'),main=$('edMainLook');
 full.hidden=!document.documentElement.requestFullscreen;
 const wasFull=!!document.fullscreenElement;
 full.onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
  }catch{toast('Already using the largest available view.')}
 };
 function updateFull(){full.innerHTML=I('expand')+(document.fullscreenElement?'Exit full screen':'Full screen')}
 document.addEventListener('fullscreenchange',updateFull);updateFull();
 const palette=modal.querySelector('.edFinishes');
 palette.innerHTML=Object.keys(metals).map(k=>'<button data-coat="'+k+'" title="'+tr(k)+'"><i class="swatch '+k+'"></i>'+tr(k)+'</button>').join('');
 let index=sideIndex,current,orbit,frame,last=0;
 function stop(){cancelAnimationFrame(frame);frame=0;$('edTurn')?.setAttribute('aria-pressed','false')}
 function draw(pose){
  const design={cfg:current.c,v:current.variant};
  if(!orbit)orbit=StudioDisplay.rotate(main,design,pose);
  else orbit.change(design,pose);
  $('edSelection').textContent=items[index].name;
  $('edShowSpecs').textContent=metalName(current.c)+' · '+finishes[current.c.finish]+' · '+(current.c.bare?styleName(current.c):current.c.gems[0].name);
  for(const b of palette.children)b.setAttribute('aria-pressed',String(b.dataset.coat===current.c.metal));
  for(const b of $('edFilms').children)b.setAttribute('aria-pressed',String(+b.dataset.film===index))
 }
 function load(i){index=i;current=structuredClone(items[i].model);draw(viewData[0])}
 for(const b of $('edFilms').children)b.onclick=()=>load(+b.dataset.film);
 for(const b of palette.children)b.onclick=()=>{current.c.metal=b.dataset.coat;draw()};
 $('edTurn').onclick=()=>{
  if(frame){stop();return}
  $('edTurn').setAttribute('aria-pressed','true');
  last=performance.now();
  function tick(now){
   if(!main.isConnected)return;
   if(now-last>=15){
    orbit.spin(.00045*Math.min(100,now-last));last=now
   }
   frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 };
 for(const [i,key] of ['edAngle','edFront','edSide'].entries())$(key).onclick=()=>{stop();draw(viewData[i])};
 main.addEventListener('pointerdown',stop);main.addEventListener('keydown',stop);
 $('edUse').onclick=()=>{
  if(index<slots.length&&index!==sideIndex){remember();sideIndex=index;loadSlot()}
  placeRing(current);redraw();close();showChosen()
 };
 disposeGuide=()=>{
  stop();document.removeEventListener('fullscreenchange',updateFull);
  if(!wasFull&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 };
 load(index)
}
