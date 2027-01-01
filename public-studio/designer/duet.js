// Only the public geometry crosses the data channel. Never send an editor slot.
const duetLimit=15*60*1000;
function duetShape(ring){
 const m=window.collectionModel(ring);
 if(!m)throw Error();
 delete m.c.contours;
 const data=JSON.stringify(m);
 if(data.length>48000)throw Error();
 return data
}
function duetSignal(text,type,session){
 const bad=()=>{throw Error('Invalid or expired code')};
 if(!text||text.length>16000||!text.startsWith('Pair.'))bad();
 const payload=JSON.parse(atob(text.slice(5)));
 if(!Array.isArray(payload)||payload.length!==4)bad();
 const [kind,id,end,sdp]=payload;
 if(kind!==type||typeof id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)||
    !Number.isSafeInteger(end)||end<=Date.now()||end>Date.now()+duetLimit||
    session&&(session.id!==id||session.end!==end)||typeof sdp!=='string')bad();
 const lines=sdp.split(/[\r\n]+/),media=lines.filter(l=>/^m=/i.test(l));
 if(media.length!==1||!/^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel$/.test(media[0]))bad();
 const candidates=lines.filter(l=>/^a=candidate:/i.test(l));
 if(!candidates.length||candidates.length>16)bad();
 for(const line of candidates){
  const fields=line.split(/\s+/);
  if(fields[1]!=='1'||!/^(udp|tcp)$/i.test(fields[2])||fields[6]!=='typ'||fields[7]!=='host'||/\s(?:raddr|rport)\s/i.test(line))bad();
  if(!/^(?:[a-f0-9-]+\.local|(?:10\.\d+|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.\d+\.\d+|f[cd][a-f0-9]{2}:[a-f0-9:]+|fe80:[a-f0-9:]+)$/i.test(fields[4]))bad()
 }
 return {id,end,description:{type,sdp}}
}
function duetStudio(){
 if(invalidPlan())return;
 remember();
 const models=slots.map(s=>structuredClone(s.model));
 // Keep each local ring's independent edit trail. Only geometry goes to a peer.
 const plans=slots.map(({pkg,goal,unit,gold,trail,position,model})=>
  ({pkg,goal,unit,gold,trail:trail?.slice(),position,original:model}));
 if(models.length===1){
  const partner=structuredClone(models[0]);
  delete partner.c.engraving;
  models.push(partner);plans.push({pkg:plans[0].pkg,goal:plans[0].goal,unit:plans[0].unit,original:structuredClone(partner)})
 }
 const names=['A','B'],fields={diameter:'Inside Ø',width:'Width',thickness:'Thickness'};
 const labels={style:R.styles,metal:metals,finish:finishes};
 const button=(id,text,css='secondary')=>'<button id="'+id+'" class="'+css+'">'+text+'</button>';
 show(title('Design together')+
  '<div class="duCards">'+names.map((n,i)=>'<div><canvas tabindex="0" aria-label="Rotate ring '+n+'"></canvas><button id="du'+i+'">Ring '+n+'<small></small></button></div>').join('')+'</div>'+
  '<div class="duNote"><span id="duState" role="status"></span>'+button('duLive','Pair phones','link')+'</div>'+
  '<div id="duSetup" hidden></div><div id="duEdit"><div id="duFields">'+
  Object.entries(fields).map(([k,v])=>'<label>'+v+' · mm<input data-measure="'+k+'" id="du'+k+'" type="text" inputmode="decimal" autocomplete="off" required min="'+ranges[k][0]+'" max="'+ranges[k][1]+'" step="'+(k==='diameter'?'.001':'.01')+'"></label>').join('')+
  Object.entries(labels).map(([k,list])=>'<label>'+cap(k)+'<select id="du'+k+'">'+Object.entries(list).map(([key,v])=>'<option value="'+key+'">'+esc(v)+'</option>').join('')+'</select></label>').join('')+'</div>'+
  '<label id="duPurity">Gold purity<select id="dukarat">'+[9,10,14,18,22].map(k=>'<option value="'+k+'">'+k+'K</option>').join('')+'</select></label>'+
  '<div class="duNote"><span id="duHelp" role="status">Drag a ring to turn it.</span>'+button('duMatch','Match look','link')+'</div>'+
  button('duKeep','Keep pair','primary')+'</div>','vDialog duet');
 let index=sideIndex,room,disposed=false;
 const setup=$('duSetup'),live=$('duLive'),note=$('duState'),help=$('duHelp'),edit=$('duEdit'),keep=$('duKeep');
 const views=names.map((_,i)=>StudioDisplay.rotate($('du'+i).previousElementSibling,design(i),viewData[0]));
 function design(i){return {cfg:models[i].c,v:models[i].variant}}
 function draw(i){
  const m=models[i].c;
  $('du'+i).querySelector('small').textContent='Ø '+m.diameter+' · '+m.width+' mm'+(m.metal==='silver'?'':' · '+m.karat+'K');
  views[i].change(design(i))
 }
 const inputs=Object.keys(fields).map(k=>$('du'+k));
 function valid(){
  const bad=inputs.find(t=>RingDecimal.read(t)===null);
  help.textContent=bad?bad.validationMessage:'Match copies the other ring’s style, metal and finish.';
  live.disabled=!room&&!!bad;
  keep.disabled=$('duMatch').disabled=!!bad;
  return !bad
 }
 function select(i){
  index=i;
  $('duPurity').hidden=models[i].c.metal==='silver';$('dukarat').value=models[i].c.karat;
  for(const k of [...Object.keys(fields),...Object.keys(labels)])$('du'+k).value=models[i].c[k];
  names.forEach((_,j)=>{
   const b=$('du'+j);
   b.setAttribute('aria-pressed',String(i===j));b.disabled=!!room&&j!==i
  });
  if(!room)note.textContent='Editing ring '+names[i];
  valid()
 }
 function change(){
  draw(index);
  if(!room?.joined)return;
  const r=room;
  clearTimeout(r.send);
  r.send=setTimeout(()=>{if(room===r)transmit(r)},120)
 }
 names.forEach((_,i)=>{
  draw(i);$('du'+i).onclick=()=>{if(!room&&valid())select(i)}
 });
 select(index);
 for(const t of inputs)t.oninput=()=>{
  if(!valid())return;
  for(const f of inputs)models[index].c[f.dataset.measure]=RingDecimal.read(f);
  change()
 };
 $('dukarat').onchange=e=>{models[index].c.karat=+e.target.value;change()};
 for(const k of Object.keys(labels))$('du'+k).onchange=e=>{
  const item=models[index];
  if(k==='style')item.c=shapedCopy(item.c,e.target.value);
  else item.c[k]=e.target.value;
  if(k==='metal')$('duPurity').hidden=item.c.metal==='silver';
  change()
 };
 $('duMatch').onclick=()=>{
  const from=models[1-index].c,item=models[index];
  item.c=shapedCopy(item.c,from.style);
  for(const k of ['metal','karat','goldStandard','finish'])item.c[k]=from[k];
  select(index);change()
 };
 function historyItem(model,band){
  const {c:cfg,variant:head}=fillModel(model);
  const group=organicStyles.includes(cfg.style)?'natural':'settings';
  return {cfg,head,group,band,rack:null,key:JSON.stringify([head,group,compact(cfg),null])}
 }
 function savedSlot(model,i){
  const {original,...slot}=plans[i];
  slot.model=model;
  // The second ring might never have opened in the main editor. Give
  // it its own starting point, but never copy the other person's history.
  if(!original)return slot;
  if(!slot.trail?.[slot.position]){
   slot.trail=[historyItem(original,'classic')];slot.position=0
  }
  const previous=slot.trail[slot.position];
  // A single duet session is one undo step, even if both sides changed.
  // Do not erase any redo steps when the ring was merely viewed.
  if(JSON.stringify(original)!==JSON.stringify(model)){
   slot.position++;
   slot.trail.length=slot.position+1;
   if(slot.trail.length>80){slot.trail.shift();slot.position--}
  }
  slot.trail[slot.position]=historyItem(model,previous.band);
  return slot
 }
 keep.onclick=()=>{
  if(!valid())return;
  if(room?.joined&&room.send)transmit(room);
  const next=models.map(savedSlot);
  finish();
  flushDraft();
  draftId=crypto.randomUUID();
  history.pushState({consult:draftId},'',modeURL(guided));
  slots=next;sideIndex=index;
  loadSlot();redraw();flushDraft();close();
  toast('Pair saved in this tab. Use Share for a copy.')
 };
 function finish(message){
  const r=room;room=null;
  if(r){
   clearTimeout(r.expiry);clearTimeout(r.send);clearTimeout(r.wait);
   r.channel?.close();r.pc.close()
  }
  if(disposed)return;
  setup.hidden=true;setup.replaceChildren();edit.hidden=false;
  live.textContent='Pair phones';
  names.forEach((_,i)=>{$('du'+i).disabled=false});
  valid();
  if(message)note.textContent=message
 }
 function check(){if(room&&Date.now()>=room.end)finish('Time up · editing here only')}
 document.addEventListener('visibilitychange',check);
 disposeGuide=()=>{
  disposed=true;finish();document.removeEventListener('visibilitychange',check)
 };
 function transmit(r){
  check();if(room!==r)return;
  clearTimeout(r.send);r.send=null;
  try{r.channel.send(duetShape(models[index]))}
  catch{finish('Unable to share · edit here')}
 }
 function connect(r,channel){
  if(room!==r||r.channel||channel.label!=='duet'){channel.close();return}
  r.channel=channel;
  channel.onopen=()=>{if(room===r&&!r.sent){r.sent=true;transmit(r)}};
  channel.onclose=channel.onerror=()=>{if(room===r)finish('Disconnected · editing here only')};
  channel.onmessage=e=>{
   check();if(room!==r)return;
   try{
    if(typeof e.data!=='string'||e.data.length>48000)throw Error();
    const other=fillModel(JSON.parse(duetShape(JSON.parse(e.data))));
    if(!r.joined){
     if(index!==r.side){models[r.side]=models[index];plans[r.side]=plans[index]}
     plans[1-r.side]={};
     index=r.side;r.joined=true;clearTimeout(r.wait);
     setup.hidden=true;setup.replaceChildren();edit.hidden=false;
     select(index);draw(index);
     note.textContent='Live · you edit '+names[index]+' until '+new Date(r.end).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
    }
    models[1-index]=other;draw(1-index)
   }catch{finish('Invalid design · connection closed')}
  }
  if(channel.readyState==='open')channel.onopen()
 }
 async function start(side){
  let r;
  try{
   duetShape(models[index]);
   const offer=side?duetSignal($('duIn').value.trim(),'offer'):null;
   const pc=new RTCPeerConnection({iceServers:[]});
   r=room={pc,side,id:offer?.id||crypto.randomUUID(),end:offer?.end||Date.now()+duetLimit};
   r.expiry=setTimeout(check,Math.max(0,r.end-Date.now())+5);
   pc.onconnectionstatechange=()=>{
    if(room===r&&['disconnected','failed','closed'].includes(pc.connectionState))finish('Connection ended · editing here only')
   };
   setup.textContent='Preparing a private code…';
   if(side){
    pc.ondatachannel=e=>connect(r,e.channel);
    await pc.setRemoteDescription(offer.description)
   }else connect(r,pc.createDataChannel('duet'));
   const local=side?await pc.createAnswer():await pc.createOffer();
   if(room!==r)return;
   await pc.setLocalDescription(local);
   if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
    const timer=setTimeout(resolve,3500);
    pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timer);resolve()}}
   });
   if(room!==r)return;
   const code='Pair.'+btoa(JSON.stringify([local.type,r.id,r.end,pc.localDescription.sdp]));
   duetSignal(code,local.type,r);
   setup.innerHTML='<p>'+(side?'Send this reply to the inviter and stay here.':'Send the invite to your partner. They tap Pair phones and paste it.')+'</p><div class="duNote"><input readonly aria-label="Pairing code" id="duOut">'+button('duCopy',side?'Copy reply':'Copy invite')+'</div>'+
    (side?'':'<label>Paste their reply'+entry+'</label>'+button('duConnect','Connect','primary'));
   const out=$('duOut');out.value=code;out.onclick=()=>out.select();
   $('duCopy').onclick=async e=>{
    const b=e.currentTarget;
    try{await navigator.clipboard.writeText(code);b.textContent='Copied'}catch{out.select();toast('Copy the selected code.')}
   };
   if(!side)$('duConnect').onclick=async()=>{
    try{
     const answer=duetSignal($('duIn').value.trim(),'answer',r);
     await pc.setRemoteDescription(answer.description);
     if(room!==r||r.joined)return;
     setup.textContent='Connecting…';
     r.wait=setTimeout(()=>{if(room===r)finish('Try sharing a QR instead.')},18000)
    }catch{if(room===r)finish('Check your reply and try again.')}
   }
  }catch{
   if(!disposed&&(!r||room===r))finish(r?'No direct connection. Edit here or use Share.':'Check the code and try again.')
  }
 }
 const entry='<textarea rows="2" spellcheck="false" autocapitalize="off" autocomplete="off" id="duIn" maxlength="16000"></textarea>';
 live.onclick=()=>{
  if(room||!setup.hidden){finish('Pairing stopped · editing here only');return}
  if(!window.RTCPeerConnection){toast('Pairing unavailable. Keep the pair and use Share instead.');return}
  edit.hidden=true;setup.hidden=false;live.textContent='Stop';
  note.textContent='Share ring '+names[index]+' · 15 minutes';
  setup.innerHTML='<p>Use the same Wi-Fi. Only exchange codes privately with your partner. They may reveal your network address.</p><p>Both share the selected design and dimensions. Photos and engravings stay here. Stop or close to disconnect. Either person can keep a copy.</p>'+
   button('duInvite','Create invite','primary')+'<label>Have an invite? Paste it here'+entry+'</label>'+button('duJoin','Join and make reply');
  $('duInvite').onclick=()=>start(0);$('duJoin').onclick=()=>start(1)
 }
}
