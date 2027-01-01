// The model and its QR code stay in this browser until the client chooses
// to share. No hand image, draft history, names of versions or rates travel.
function renderCode(link,box){
 if(link.length>2900){box.textContent='This sculpted design is too detailed for a QR code. Use the editable file or link above.';return}
 const code=qrcode(0,link.length>2200?'L':'M');
 code.addData(link);code.make();
 box.innerHTML=code.createSvgTag({cellSize:5,margin:20,scalable:true,alt:'Editable design QR code'});
 box.onclick=()=>box.classList.toggle('large')
}
async function shareDesign(whole=false){
 remember();
 show(title(whole?'Share Client Studio':'Share your design')+'<div id="vQR" aria-live="polite">Preparing your design…</div><p id="vLinkNote">Anyone with the link can open an editable copy, including your engraving. Only the current '+(slots.length===2?'pair is':'ring is')+' shared.</p><div id="vShareActions" hidden><label>Editable link<input id="vURL" readonly></label><div class="vRow"><button class="primary" id="vCopy">Copy link</button><button class="secondary" id="vNative" hidden>Share</button><button class="secondary" id="vFile">Save ring file</button></div></div><button class="link" id="vRead">'+I('upload')+'Open a saved ring file</button>','vDialog');
 const box=$('vQR'),actions=$('vShareActions');
 modal.classList.add('clientShare');
 if(!whole&&!deskRole){
  const button=document.createElement('button');
  button.className='primary';button.id='vAppointment';button.textContent=appointmentLabel;
  button.onclick=()=>workshopRequest().catch(fail);
  $('vLinkNote').before(button)
 }
 actions.after(box);
 $('vRead').onclick=importFile;
 if(studioExtras)studioExtras.shareTabs(whole);
 if(whole){
  $('vLinkNote').textContent='Anyone with this link can explore the collection and start a ring. No current design is included.';
  $('vFile').hidden=$('vRead').hidden=true;
  $('vURL').parentNode.firstChild.textContent='Client Studio link';
 }
 const token=whole?'':await encodePass({rings:slots.map(s=>({...s.model,package:s.pkg})),active:sideIndex}).catch(()=>null);
 if(!box.isConnected)return;
 if(!whole&&!token){box.textContent='Unable to prepare this design. Check the measurements.';return}
 const link=location.origin+(whole?'/studio/?mode=client':'/studio/client#ring='+token);
 $('vURL').value=link;$('vURL').onclick=e=>e.target.select();
 $('vFile').onclick=()=>download(new Blob([token],{type:'application/octet-stream'}),'Ring-Studio.ring');
 $('vCopy').onclick=async()=>{
  try{await navigator.clipboard.writeText(link);toast(whole?'Client Studio link copied':'Editable link copied')}
  catch{$('vURL')?.select();toast('Select Copy to keep this link.')}
 };
 if(navigator.share){
  $('vNative').hidden=false;
  $('vNative').onclick=()=>navigator.share({title:(whole?'Client Studio · ':'My design · ')+shopName,url:link}).catch(e=>{if(e.name!=='AbortError')toast('Use Copy link or Save ring file.')})
 }
 actions.hidden=false;
 requestAnimationFrame(()=>{if(box.isConnected)try{renderCode(link,box)}catch{box.textContent='Use the editable link or file above.'}})
}
function pickFile(accept,ready){
 const input=document.createElement('input');input.type='file';input.accept=accept;input.hidden=true;modal.append(input);
 input.onchange=()=>{if(input.files.length)ready(input.files[0]);input.remove()};input.click()
}
function importFile(origin=$('vRead')){
 if(!origin?.isConnected)origin=$('vRead');
 pickFile('.ring',async file=>{
  try{
   if(file.size>470000)throw Error();
   const decoded=await decodePass((await file.text()).trim());
   if(!origin.isConnected)return;
   show(title('Open saved '+(decoded.rings.length===2?'pair':'ring')+'?')+'<p>Your current draft stays in this tab. Use Back to return to it.</p><div class="vRow">'+action('close','Cancel','','secondary')+'<button class="primary" id="vImport">Open design</button></div>','vDialog');
   $('vImport').onclick=async()=>{
    const token=await encodePass(decoded);flushDraft();
    location.assign(modeURL(guided)+'#ring='+token)
   }
  }catch{toast('Choose a complete .ring file saved from this designer.')}
 })
}
function engraveRing(){
 const existing=c.engraving||{text:'',style:'serif',mark:'',seed:Math.floor(Math.random()*9999)+1};
 show(title('Engrave your ring')+'<canvas id="vEngraveView" tabindex="0" aria-label="Engraving preview. Drag to turn."></canvas><label>Names, date or message<input type="text" autocomplete="off" id="vWords" maxlength="36" placeholder="L + M  ·  30.12.26"></label><div class="vChips">'+['♡','∞','✧','·','&amp;','+'].map(s=>'<button data-symbol>'+s+'</button>').join('')+'</div><div class="vRow"><label>Lettering<select id="vLetter"><option value="serif">Classic</option><option value="script">Italic</option><option value="sans">Modern</option></select></label><label>Add a date<input type="date" id="vDate"></label></div><div class="vChips"><button id="vPrint">Fingerprint motif</button><button id="vPattern">Change pattern</button></div><p>Drag to turn the ring. The print is decorative. Confirm placement and lettering with your jeweller.</p><div class="vRow"><button class="secondary" id="vErase">Clear</button><button class="primary" id="vInscribed">Apply engraving</button></div>','vDialog');
 const field=$('vWords'),font=$('vLetter'),print=$('vPrint'),sample=$('vPattern');
 let seed=existing.seed,marked=!!existing.mark;
 field.value=existing.text;font.value=existing.style;
 const angle={az:c.bare?0:Math.PI,elev:.06,roll:0,zoom:1.06};
 const preview=StudioDisplay.rotate($('vEngraveView'),{cfg:c,v:currentHead()},angle);
 function update(){
  const text=field.value.trim(),ok=plainText(text,36);
  $('vInscribed').disabled=!ok;field.setCustomValidity(ok?'':'Please remove unsupported characters such as < or >.');
  print.setAttribute('aria-pressed',String(marked));sample.hidden=!marked;
  const cfg={...c};
  if((ok&&text)||marked)cfg.engraving={text:ok?text:'',style:font.value,mark:marked?'fingerprint':'',seed};
  else delete cfg.engraving;
  preview.change({cfg,v:currentHead()});return cfg
 }
 function insert(value){
  if(field.value.length+value.length>36){toast('Keep the message to 36 characters.');return}
  field.value+=value;update()
 }
 for(const b of modal.querySelectorAll('[data-symbol]'))b.onclick=()=>insert(b.textContent);
 $('vDate').onchange=e=>{if(e.target.value)insert((field.value?' ':'')+e.target.value.split('-').reverse().join('.'));e.target.value=''};
 field.oninput=font.onchange=update;
 print.onclick=()=>{marked=!marked;update()};sample.onclick=()=>{seed=1+seed%9999;update()};
 $('vErase').onclick=()=>{field.value='';marked=false;update()};
 $('vInscribed').onclick=()=>{
  if(!field.reportValidity())return;
  c=update();refresh();close();
  if(c.engraving)stage.change(concept(selectedIndex()),angle)
 };update()
}

// A quote is a snapshot of just the visible ring(s). Never capture the editor,
// source photograph, device camera, other versions, or a customer record.
const appointmentLabel='Book an appointment & get quote';
const workshopPackages=[
 {id:'essential',name:'The Essential'},
 {id:'signature',name:'Signature Gem Discovery'},
 {id:'ceremony',name:'The Ceremony'}
];
function workshopSource(id){
 if(id&&printRings.some(r=>r.id===id))return id;
 return typeof id==='string'&&/^(essential|signature|ceremony)-\d{2}$/.test(id)&&window.starterDesign?.(id)?id:''
}
function workshopStone(g){
 if(g.name&&g.name!=='Custom stone')return g.name;
 // An unlabelled catalogue or photo colour cannot identify a mineral.
 const [r,gc,b]=g.color.slice(1).match(/../g).map(byte=>parseInt(byte,16));
 const high=Math.max(r,gc,b),low=Math.min(r,gc,b),span=high-low;
 const hue=span?((high===r?(gc-b)/span:high===gc?2+(b-r)/span:4+(r-gc)/span)*60+360)%360:0;
 const colour=high<40?'Black':span<25?(high>210?'White':'Grey'):
   hue<12||hue>=345?'Red':hue<42?(high<170?'Brown':'Orange'):hue<68?'Yellow':
   hue<165?'Green':hue<194?'Teal':hue<253?'Blue':hue<299?'Purple':'Pink';
 return colour+' stone ('+g.color+')'
}
function workshopRing(model,index,pair){
 const {c:cfg,variant:v}=model;
 const slot=slots[index],source=workshopSource(slot.source);
 const pkg=designPackage(workshopPackages,model.package||slot.pkg||printRings.find(r=>r.id===source)?.package||source.split('-')[0],cfg)
   ||designPackage(workshopPackages,null,cfg);
 // Use the same estimate and preparation allowance shown in Metal needed.
 const plan=metalFor(slot.model.c,v);
 const name=pair?'Ring '+(index?'B':'A'):'Ring';
 const metal=metalName(cfg);
 const material=metal+(cfg.inlay?' with '+metals[cfg.inlay.metal].toLowerCase()+' '+cfg.inlay.pattern+' inlay':'');
 const rows=[
  name+' · '+pkg.name+(source?' · '+source:''),
  material+' · '+styleName(cfg)+' · '+profileName(cfg)+' · '+finishes[cfg.finish],
  'Inside Ø '+cfg.diameter+' mm · Width '+cfg.width+' mm · Thickness '+cfg.thickness+' mm'
 ];
 if(plan?.ok){
  rows.push(massLabel(cfg)+' '+grams(plan.band)+(plan.hasStones?' · Settings '+grams(plan.mounting)+(plan.weighed?' (weighed)':''):''));
  rows.push('Estimated metal '+grams(plan.finished)+' · Prepare '+grams(plan.total)+' incl. '+plan.allowance+'% extra');
  if(cfg.inlay||plan.proxy)rows.push([cfg.inlay?'Inlay excluded':null,plan.proxy?'Approximate white gold density':null].filter(Boolean).join(' · '))
 }else rows.push('Metal weight to be checked at the workshop');
 if(cfg.bare)rows.push('No stones');
 else{
  // Combine identical accents while preserving different sizes and settings.
  const accents=new Map();
  cfg.gems.forEach((g,i)=>{
   const gem=[workshopStone(g),cutLabel(g.shape)+(g.dome&&g.shape!=='cabochon'?' dome':''),
    g.length+' × '+g.width+(g.depth?' × '+g.depth:'')+' mm',i?RS.accent(g,v,cfg):RS.label(cfg,v)].filter(Boolean).join(' · ');
   if(i)accents.set(gem,(accents.get(gem)||0)+1);
   else rows.push('Centre · '+gem)
  });
  for(const [gem,n] of accents)rows.push('Accent · '+n+' × '+gem)
 }
 const market=marketRef(slot,cfg);
 if(market)rows.push('The Gem Lab · '+market+' · Confirm price and availability');
 const engraving=engravingLabel(cfg);
 if(engraving)rows.push('Engraving · '+engraving);
 return {cfg,v,pkg,source,rows,market}
}
// Draw the materials into the actual file. Messaging apps can discard a
// photo caption or a text attachment when receiving a native image share.
async function workshopImage(items,target){
 const pair=items.length===2,photos=[];
 for(const item of items){
  const photo=canvas(pair?548:1096,pair?400:590);
  const current=()=>target.isConnected&&modal.open;
  if(!current())return;
  await StudioDisplay.exportView(photo,{cfg:item.cfg,v:item.v},viewData[0],{current});
  if(!current())return;
  photos.push(photo)
 }
 const p=target.getContext('2d'),ink='#163b33',brass='#845522';
 const lines=[];
 let y=photos[0].height+210;
 function line(value,font,color,step){
  p.font=font;
  let part='';
  for(const word of value.split(' ')){
   const next=part?part+' '+word:word;
   if(part&&p.measureText(next).width>1070){lines.push({part,font,color,y});y+=step;part=word}
   else part=next
  }
  lines.push({part,font,color,y});y+=step
 }
 for(const item of items){
  line(item.rows[0],'bold 34px Arial',brass,52);
  for(const row of item.rows.slice(1))line(row,'32px Arial',ink,45);
  y+=28
 }
 target.width=1200;target.height=y+65;
 p.fillStyle='#fcfaf5';p.fillRect(0,0,target.width,target.height);
 p.strokeStyle='#d8c8af';p.lineWidth=2;p.strokeRect(22,22,1156,target.height-44);
 p.fillStyle=brass;p.font='bold 23px Arial';p.textAlign='center';
 p.fillText(shopName.toUpperCase(),600,74,1070);
 p.fillStyle=ink;p.font='52px Georgia';p.fillText('Appointment & quote request',600,136);
 photos.forEach((image,i)=>p.drawImage(image,52+i*548,150));
 p.textAlign='left';
 for(const row of lines){
  p.fillStyle=row.color;p.font=row.font;p.fillText(row.part,62,row.y,1070)
 }
 p.font='25px Arial';p.fillStyle=brass;
 p.fillText('Metal estimates exclude stones. The workshop will confirm weights, pricing and availability.',62,y,1070);
 target.hidden=false;
 return new Promise(resolve=>target.toBlob(resolve,'image/png'))
}
// A customer can request a made-for-them ring without changing a draft or
// booking a workshop. Only the chosen geometry goes into the WhatsApp draft.
async function commissionIdea(model){
 const selected=structuredClone(model);
 delete selected.c.engraving;
 const token=await encodePass({rings:[selected],active:0});
 const url=new URL('/studio/client',location.origin);
 url.hash='ring='+token;
 const {c:cfg,variant}=selected;
 const summary=[metalName(cfg),styleName(cfg),finishes[cfg.finish],cfg.width+' mm band',
  cfg.bare?'No stones':cfg.gems[0].name+' · '+cutLabel(cfg.gems[0].shape)+' · '+RS.label(cfg,variant)].join(' · ');
 const message='Hello The Ring Experience, could your jeweller make this ring for me? Please confirm the size, price and lead time.\n\n'+summary+'\n'+url.href;
 return 'https://wa.me/94769012344?text='+encodeURIComponent(message)
}
function workshopDraft(items,summary,token){
 const intro='Hello The Ring Experience, I would like to book an appointment and get a quote for '+(items.length===2?'these two rings.':'this ring.')+' Please confirm available times and pricing.';
 const base='https://wa.me/94769012344?text=';
 const url=new URL('/studio/client',location.origin);
 url.searchParams.set('quote','1');
 items.forEach(({source},i)=>{if(source)url.searchParams.set(i?'pair':'design',source)});
 const notes=intro+'\n\n'+summary;
 const link=token?url.href+'#ring='+token:'';
 // Long sculpted shapes may have hundreds of kilobytes of vertices. Never
 // truncate a fragment or promise a link when using the attachment fallback.
 const encode=text=>new URLSearchParams({text}).toString().slice(5).replaceAll('+','%20');
 const fits=text=>text.length<=3200&&base.length+encode(text).length<=3200;
 const compact=items.map(({rows,cfg})=>{
  const centre=cfg.gems[0];
  const gems=cfg.bare?'No stones':workshopStone(centre)+' '+cutLabel(centre.shape)+' '+dims(centre)+(cfg.gems.length>1?' + '+(cfg.gems.length-1)+' accents':'');
  return [rows[0],metalName(cfg)+' · Ø '+cfg.diameter+' mm',rows[3],rows[4],gems].join('\n')
 }).join('\n\n');
 const short='Please book an appointment and quote for my design.';
 const brief=short+'\n\n'+compact;
 const preview='\n\nOpen my design preview:\n'+link;
 // Keep the editable model intact before sacrificing it for extra text.
 const compactLink=url.origin+url.pathname+'?quote=1#ring='+token;
 const linked=link&&[notes+preview,brief+preview,short+'\n'+link,'Appointment & quote\n'+link,
  'Appointment & quote\n'+compactLink].find(fits);
 const message=linked||(fits(notes)?notes:brief);
 return {href:base+encode(message),linked:!!linked,link,notes,message}
}
function workshopBooking(link,items,summary,snapshot,commission=false){
 // Keep both ring models out of query strings, analytics, email and shared previews.
 const item=items.find(i=>i.pkg.id==='ceremony')||items.find(i=>i.pkg.id==='signature')||items[0];
 const params=new URLSearchParams({from:'studio'});
 if(!commission){
  params.set('package',item.pkg.name);params.set('tier',item.pkg.id);
  if(items.length>1)params.set('makers','2');
  if(item.source&&items.length===1)params.set('design',item.source);
 }
 link.href=commission?'/custom-jewellery-sri-lanka/?from=studio#enquire':'/bookexperience/?'+params;
 link.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  try{
   const key='tre.studio.quote.v1';
   sessionStorage.removeItem(key);
   // The booking summary is deliberately separate from the private file.
   // In particular do not copy inscriptions into the general staff email.
   const notes=summary.split('\n').filter(line=>!line.startsWith('Engraving ·')).join('\n');
   sessionStorage.setItem(key, JSON.stringify({summary:notes.length<=2200?notes:items.filter(i=>i.market).map(i=>'The Gem Lab · '+i.market).join('\n'),marketCodes:items.map(i=>i.market),design:snapshot,createdAt:Date.now()}))
  }catch{/* The destination explicitly warns if the design is unavailable. */}
 }
}
async function workshopRequest(received=false){
 if(deskRole||invalidPlan())return;
 remember();
 const snapshot=cleanPass({rings:slots.map(s=>({...s.model,package:s.pkg})),active:sideIndex});
 const items=snapshot.rings.map((model,i)=>workshopRing(model,i,snapshot.rings.length===2));
 const summary=items.map(({rows})=>rows.join('\n')).join('\n\n')+'\nMetal estimates exclude stones.';
 const fileName='The-Ring-Experience-design.png';
 show(title(received?'Shared design':'Your quote request')+
  '<p id="rqFit" class="vRateSource"></p>'+
  '<div class="rqPaper"><canvas id="rqCard" hidden aria-label="Design image with materials and estimates"></canvas><span id="rqStatus" role="status">Rendering your design…</span></div>'+
  '<div class="requestRoutes"><a id="rqBook" class="primary">Book this design '+I('arrow')+'</a>'+
  '<a id="rqCommission" class="secondary">Make it for me · Ask about delivery</a></div>'+
  (received?'<button class="secondary" data-do="close">Edit this design</button>':
   '<div class="rqReview"><button class="link" id="rqCopyLink" hidden>Copy preview link</button>'+
   '<details><summary>Design details</summary><div id="rqSummary"></div><button class="link" id="rqCopy">Copy details</button></details></div>'+
   '<input id="rqURL" readonly hidden aria-label="Editable design preview link">'+
   '<a id="rqWhatsApp" class="secondary" target="_blank" rel="noopener noreferrer" hidden>Continue to WhatsApp '+I('arrow')+'</a>'+
   '<p id="rqNote" role="status"></p>')+
  '<div class="vRow"><button class="secondary" hidden id="rqShare">'+I('upload')+'Share image</button>'+
  '<button class="secondary" id="rqSave" disabled>'+I('download')+'Save image</button>'+
  '<button class="secondary" id="rqFile" hidden>Save ring file</button></div>'+
  '<p id="rqAttach" hidden></p>'+
  (received?'<details><summary>Design details</summary><div id="rqSummary"></div></details>':
   ''),'vDialog rqDialog'+(received?' received':''));
 const target=$('rqCard'),status=$('rqStatus'),save=$('rqSave'),share=$('rqShare');
 if(items.length===2)target.parentNode.classList.add('pair');
 const current=()=>target.isConnected&&modal.open;
 $('rqSummary').textContent=summary;
 const review=items.some(i=>i.cfg.metal!=='silver'||i.cfg.inlay||(!i.cfg.bare&&(i.v>1||i.cfg.gems.length>1||i.cfg.setting)));
 const tier=items.find(i=>i.pkg.id==='ceremony')||items.find(i=>i.pkg.id==='signature')||items[0];
 const text=review?'Our jeweller will check the setting, metal and session length.':'A jeweller will check the fit and final price.';
 function updateBrief(){
  if(!current())return;
  const menu=rates&&!expiredRates()&&rates.packages.find(p=>p.id===tier.pkg.id);
  const price=Number.isFinite(menu?.price)?' · '+cash(menu.price)+' per maker before extras':'';
  const ref=items.map((item,index)=>marketLine(slots[index],item.cfg)).filter(Boolean).join(' ');
  $('rqFit').textContent=[tier.pkg.name+price+'.',text,ref].filter(Boolean).join(' ');
 }
 updateBrief();
 Promise.allSettled([getRates(),items.some(i=>i.market)&&checkMarket()]).then(updateBrief);
 workshopBooking($('rqBook'),items,summary,snapshot);
 workshopBooking($('rqCommission'),items,summary,snapshot,true);
 // Resolve the link and the rendered file independently. A slow graphics
 // worker or an unavailable native share sheet must never block WhatsApp.
 const image=workshopImage(items,target).catch(()=>null);
 let draft;
 if(!received){
  const token=await encodePass(snapshot).catch(()=>null);
  if(!current())return;
  draft=workshopDraft(items,summary,token);
  const wa=$('rqWhatsApp');
  wa.href=draft.href;wa.hidden=false;
  const paste=draft.link&&!draft.linked&&draft.link.length<=32000;
  $('rqNote').textContent=(draft.linked?'The WhatsApp draft includes an editable design link with your materials and any engraving.':
   paste?'The link is too long to prefill. Copy the preview link, then paste it into the WhatsApp draft. It includes any engraving.':
   'This design is too detailed for a WhatsApp link. Attach the saved image or ring file, including any engraving.')+
   ' Review and tap Send. The workshop will confirm your appointment.';
  if(draft.link){
   const copy=$('rqCopyLink'),field=$('rqURL');
   copy.hidden=false;
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(draft.link);toast('Editable preview link copied')}
    catch{
     if(!current())return;
     field.value=draft.link;field.hidden=false;field.focus();field.select();toast('Select Copy to keep your preview link.')
    }
   }
  }
  if(!draft.linked&&token){
   $('rqFile').hidden=false;
   $('rqFile').onclick=()=>download(new Blob([token],{type:'application/octet-stream'}),'Ring-Studio.ring')
  }
  $('rqCopy').onclick=async()=>{
   try{await navigator.clipboard.writeText(draft.notes);toast('Request copied')}
   catch{window.getSelection()?.selectAllChildren($('rqSummary'));toast('Choose Copy to keep your details.')}
  }
 }
 const blob=await image;
 if(!current())return;
 if(!blob){status.textContent='Image unavailable. Your design details are below.';save.hidden=true;return}
 status.hidden=true;save.disabled=false;
 save.onclick=()=>download(blob,fileName);
 let file;
 try{
  file=new File([blob],fileName,{type:blob.type});
  share.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}))
 }catch{share.hidden=true}
 const help=$('rqAttach');
 if(!received){
  help.hidden=false;
  help.textContent=share.hidden?'For an image attachment, save it here and add it in the chat with +94 76 901 2344.':
   'To send the picture, choose Share image, then WhatsApp and +94 76 901 2344.'
 }
 if(!share.hidden)share.onclick=async()=>{
  const data={files:[file]};
  try{
   if(draft&&navigator.canShare({files:[file],text:draft.message}))data.text=draft.message;
   await navigator.share(data)
  }
  catch(error){if(error.name!=='AbortError')toast('Save the image and attach it in WhatsApp.')}
 }
}
