import {readWave} from './wave.js';

// Preserve simultaneous changes to different rings, controls and knots. A
// deliberate change to the same control supersedes the previous value.
export function mergeWave(base,local,remote){
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 return remote.map((ring,i)=>{
  const old=base[i],own=local[i],next={...ring};
  for(const key of ['metal','stone','contour']){
   if(!same(own[key],old[key])){
    if(own[key]===undefined)delete next[key];
    else next[key]=own[key]
   }
  }
  next.knots=ring.knots.map((v,j)=>own.knots[j]===old.knots[j]?v:own.knots[j]);
  return next
 })
}

export function liveWave({get,apply,locked,invite,share}){
 const $=id=>document.getElementById(id),dialog=$('studioShare'),note=$('shareNote'),field=$('studioUrl');
 const mark=document.querySelector('.wHeading span'),labels=dialog.querySelector('label'),info=dialog.querySelector('p');
 const actions=document.createElement('section');actions.id='wTogether';dialog.append(actions);
 const status=document.createElement('button');
 status.id='wLive';status.hidden=true;status.onclick=()=>open();status.setAttribute('aria-label','Manage live design session');
 mark.after(status);
 let base=null,revision=0,key='',expiry=0,timer,idle=0,failures=0,controller,closed=false,busy=false,stopping=false;
 let nextInvite=invite,joining=false;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const pending=()=>key&&!same(base,get());
 function schedule(ms){
  clearTimeout(timer);
  if(!closed&&key&&!document.hidden)timer=setTimeout(poll,ms)
 }
 async function request(payload){
  const abort=new AbortController();controller=abort;
  const timeout=setTimeout(()=>abort.abort(),9500);
  try{
   const res=await fetch('/studio/together',{method:'POST',cache:'no-store',redirect:'error',credentials:'omit',signal:abort.signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   if(!res.ok)throw Object.assign(Error('Session unavailable'),{status:res.status});
   const result=await res.json();
   if(closed)throw Error();
   if(payload.action==='end'&&result?.ended===true)return result;
   const pair=readWave(result?.pair);
   if(!pair||!Number.isSafeInteger(result.revision)||result.revision<1||!Number.isSafeInteger(result.expiresAt))throw Error();
   return {pair,revision:result.revision,expiresAt:result.expiresAt}
  }finally{clearTimeout(timeout);if(controller===abort)controller=null}
 }
 function setState(message=''){
  mark.hidden=!!key;status.hidden=!key;
  if(!key)return;
  status.textContent=message||('Live · '+Math.max(1,Math.ceil((expiry-Date.now())/60000))+' min left');
  if(dialog.open&&key)note.textContent=message||'Keep this screen open to stay connected.'
 }
 function reset(message){
  clearTimeout(timer);controller?.abort();
  key='';base=null;revision=0;stopping=false;nextInvite='';failures=0;joining=false;
  setState();field.value='';
  if(!closed){
   if(dialog.open)open(message);
   $('wMessage').textContent=message
  }
 }
 async function poll(){
  clearTimeout(timer);
  if(closed||!key||busy||document.hidden)return;
  if(expiry<=Date.now())return reset('Live session ended. Your copy is still editable.');
  if(locked())return schedule(350);
  busy=true;
  let delay=2600;
  const editing=pending(),payload={room:key,action:editing?'edit':'read'};
  const sent=get();
  if(editing){payload.pair=sent;payload.revision=revision;setState('Saving changes…')}
  try{
   const result=await request(payload);
   if(closed||!key)return;
   if(revision!==result.revision){
    const merged=mergeWave(editing?sent:base,get(),result.pair);
    base=result.pair;revision=result.revision;
    if(!same(merged,get()))apply(merged);
    idle=0
   }else idle++;
   failures=0;setState(pending()?'Saving changes…':'');
   delay=pending()?350:idle<5?2500:idle<14?5000:9000;
  }catch(e){
   if(closed||!key)return;
   if(e.status===404)return reset('Session expired or ended. Your copy is still editable.');
   if(e.status===409){
    // Rebase unsent edits onto the winning revision on the next read.
    try{
     const result=await request({room:key,action:'read'});
     const merged=mergeWave(base,get(),result.pair);
     base=result.pair;revision=result.revision;
     if(!same(merged,get()))apply(merged);
     setState('Changes combined');delay=600;failures=0
    }catch{failures++;setState('Reconnecting…');delay=4500}
   }else{
    failures++;
    setState(navigator.onLine?'Reconnecting…':'Offline · changes pending');
    delay=e.status===429?15000:Math.min(25000,2000*2**failures)
   }
  }finally{busy=false;if(!closed&&!stopping&&key)schedule(delay)}
 }
 const btn=(name,run)=>{
  const el=document.createElement('button');el.textContent=name;el.onclick=run;actions.append(el);return el
 };
 function detail(text){
  const p=document.createElement('p');p.textContent=text;actions.append(p)
 }
 function lock(yes){for(const b of actions.querySelectorAll('button'))b.disabled=yes}
 async function connect(join){
  if(joining||closed||key)return;
  joining=true;lock(true);note.textContent=join?'Joining…':'Starting…';
  const room=join?nextInvite:Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
  const original=get();
  try{
   const reply=await request(join?{action:'read',room}:{action:'new',room,pair:original});
   if(closed)return;
   key=room;nextInvite='';revision=reply.revision;base=reply.pair;expiry=reply.expiresAt;
   if(join)apply(base);
   $('wMessage').textContent='';
   if(dialog.open){if(join)dialog.close();else open()}
   setState();schedule(2000)
  }catch(e){
   if(closed)return;
   note.textContent=e.status===404?'This invitation expired or the session ended.':e.status===429?'The studio is busy. Try in a moment.':'Live design is unavailable. You can still share an editable copy.'
  }finally{joining=false;lock(false)}
 }
 async function stop(){
  if(busy){note.textContent='Finishing an update. Please try again in a moment.';return}
  if(stopping||closed||!key)return;
  stopping=true;lock(true);clearTimeout(timer);
  try{
   await request({room:key,action:'end',revision});
   if(!closed)reset('Live session ended. Both copies remain editable.')
  }catch(e){
   if(closed)return;
   if(e.status===404)return reset('This session has ended.');
   note.textContent=e.status===409?'Your partner just edited the rings. Please retry.':'Could not end the session. Please try again.';
   stopping=false;schedule(500)
  }finally{lock(false)}
 }
 function open(message=''){
  actions.replaceChildren();share();
  if(nextInvite){
   $('shareTitle').textContent='Design together';
   info.textContent='Join a shared pair for up to 30 minutes. This will replace the pair on screen. Anyone with the link can see and change the design. Only curves, metals and stone choices are shared.';
   btn('Join live design',()=>connect(true));
   btn('Keep my own pair',()=>{nextInvite='';dialog.close()})
  }else if(key){
   $('shareTitle').textContent='Design together';
   info.textContent='Invite someone you trust. Anyone with the link can see, edit or end this session. Photos and audio stay on your device.';
   field.value=new URL('/studio/#together='+key,location.origin).href;
   labels.textContent='Private invitation · until '+new Date(expiry).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
   btn('Leave and keep my copy',()=>reset('You left the session. The invitation stays active until it expires.'));
   btn('End session for everyone',stop)
  }else{
   btn('Design together live',()=>connect(false));
   detail('Create a 30-minute invitation. Anyone with the link can edit this pair. Only the curves, metals and stone choices are shared.')
  }
  field.hidden=labels.hidden=dialog.querySelector('.shareActions').hidden=!!nextInvite;
  note.textContent=message;lock(joining||stopping)
 }
 function visibility(){if(key)schedule(150)}
 function leaving(){clearTimeout(timer);controller?.abort()}
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('online',visibility);
 window.addEventListener('pagehide',leaving);
 if(nextInvite)open();
 return {
  open,changed(){if(key&&!busy&&!stopping){idle=0;setState('Saving changes…');schedule(400)}},
  dispose(){
   closed=true;leaving();
   window.removeEventListener('online',visibility);
   window.removeEventListener('pagehide',leaving);
   document.removeEventListener('visibilitychange',visibility);
   actions.remove();field.value='';field.hidden=labels.hidden=dialog.querySelector('.shareActions').hidden=false;
   if(dialog.open)dialog.close()
  }
 }
}
