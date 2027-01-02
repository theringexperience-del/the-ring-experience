import '../designer/gpu.js';
import {pieces,defaultPiece,stones as gems,fields,toRing} from './piece-model.js';
import {hashFor,checkDesign} from './sets.js';
import {pieceMeshes} from './piece-mesh.js';

const categories={ring:'Rings',bangle:'Bracelets',earrings:'Earrings',nose:'Nose studs',pendant:'Pendants'};
const names={ring:'ring',bangle:'bracelet',earrings:'pair',nose:'stud',pendant:'pendant'};
const priorities={earrings:'leaf lotus cascade halo fan lantern moon wave compass heart knot stud drop hoop',pendant:'lotus cascade halo moon leaf sun compass wave heart knot lantern circle bar solo'};
const metals={silver:'Sterling silver',yellow:'18K yellow gold',rose:'18K rose gold',red:'18K red gold',white:'18K white gold'};
const stones={sapphire:'#1648a1',ruby:'#b33254',aquamarine:'#9cdce3',yellow:'#e5ac29',diamond:'#e8eef4'};
const pad=n=>String(n).padStart(2,'0');
const fmt=v=>Number(v.toFixed(2))+' mm';
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const colors=Object.fromEntries(Object.entries(stones).map(([k,color])=>[color,gems[k].name]));
const art={'sample-1':{yellow:'lagoon',silver:'sterling',rose:'blush'},'sample-2':{silver:'tide'},'sample-3':{rose:'lotus'}};
const base='/studio/luxe/';
const website=true;
function shelf(){
 const groups={};
 for(const [type,piece] of Object.entries(pieces)){
  const styles=priorities[type]?.split(' ')||Object.keys(piece.styles);
  groups[type]=styles.map((style,i)=>{
   const p=defaultPiece(type,style),all=fields(p);
   const field=all.find(f=>f.key==='width')||all.find(f=>f.key==='gauge')||all[0];
   const {key,label,min,max,step}=field;
   return {type,index:i,name:piece.styles[style],p,metal:p.metal,key,width:p[key],min:style==='bar'?4.6:min,max,step,label,stone:p.bare?null:gems[p.stone].color}
  })
 }
 return groups
}
const icons={adjust:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',heart:'M12 20.5C9 18 2.3 13.8 2.3 8.5a5.2 5.2 0 0 1 9.7-2.7 5.2 5.2 0 0 1 9.7 2.7c0 5.3-6.7 9.5-9.7 12Z',back:'M20 12H4m6-6-6 6 6 6',more:'M4.5 11.15a.85.85 0 1 0 .01 0m7.49 0a.85.85 0 1 0 .01 0m7.49 0a.85.85 0 1 0 .01 0',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',arrow:'M3 12h17m-7-7 7 7-7 7',diagonal:'M5 19 19 5M6 5h13v13',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',stars:'M10 3q.7 8 8 9-7.3 1-8 9-.7-8-8-9 7.3-1 8-9ZM19 2v6m-3-3h6m-2 12v4m-2-2h4',date:'M7 2v5m10-5v5M3 10h18m-16-6h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Zm4 11 2 2 4-4',expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',close:'M5 5l14 14M5 19 19 5',reset:'M4 9V3m0 6h6m-6 0a8.5 8.5 0 1 1 .6 8',orbit:'M8 8a10 4.5 0 1 0 8 0m-2 5 3 3-3 3M8 7h8m-4-3 4 3-4 3',design:'M12 8a7 7 0 1 0 .01 0M8 4l2-2h4l2 2-4 4zM8 4h8',tick:'M4 12l5 5 11-11'}
const svg=n=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="'+icons[n]+'"/></svg>'
const drawings={
 ring:'<ellipse cx="16" cy="19.5" rx="10.2" ry="9.2"/><path d="m10 9 3-4h6l3 4-6 6zM10 9h12m-8-4 2 10 2-10"/>',
 bangle:'<ellipse cx="16" cy="17" rx="14" ry="8" transform="rotate(-23 16 17)"/><path d="M3 23c4 3 12 1 17-2s9-7 9-10"/><path d="m16 19 3-3 3 3-3 3z"/>',
 earrings:'<path d="M9 11c-1 3-5 6-5 10a5 5 0 0 0 10 0c0-4-4-7-5-10ZM23 11c-1 3-5 6-5 10a5 5 0 0 0 10 0c0-4-4-7-5-10Z"/><circle cx="9" cy="8" r="2.4"/><circle cx="23" cy="8" r="2.4"/><path d="M7 20v2m14-2v2"/>',
 nose:'<path d="M14 16 5 25q-2 2 0 4l2 1m3-18 7-7 7 1 2 7-7 7zM11 12l9-2 4-4m-4 4-1 10m-2-15 3 5"/>',
 pendant:'<path d="M4 3q4 8 12 10Q24 11 28 3M16 16l-2-4a2.4 2.4 0 1 1 4 0z"/><circle cx="16" cy="22" r="6.8"/><path d="m12 22 4-4 4 4-4 4z"/>'
};
export function mountAtelier({root,box,viewState,featured,workspace,menu,editor,scope,favourites,sharePiece}){
 const signal=new AbortController(),$=id=>root.querySelector('#'+id),inStudio=$('studio'),canvas=$('feature'),shot=$('beauty'),stage=$('turn'),saved=$('saveFeature');
 const listen=(el,k,fn)=>el.addEventListener(k,fn,{signal:signal.signal});
 const rows={ring:featured.map((item,index)=>{
  const {c}=item.model;
  return {item,index,type:'ring',name:item.title,width:c.width,metal:c.metal,stone:c.bare?null:c.gems[0]?.color}
 }),...shelf()};
 const orig=()=>rows[current.type][current.index];
 const memory=viewState.resume;
 let current={...(memory||rows.ring[0])},undo,edit=false;
 const lights=window.ringLights,lightKey='tre.public.lighting.v1';
 let light=lights[0];
 try{light=lights.find(l=>l.mode===sessionStorage.getItem(lightKey))||light}catch{}
 const chooser=document.createElement('dialog');
 chooser.className='lxLights';
 chooser.setAttribute('aria-label','Showroom lighting');
 chooser.innerHTML='<div><h2>Showroom lighting</h2><button type="button" aria-label="Close lighting">×</button></div><p>See the same design in a different light.</p>';
 chooser.querySelector('button').onclick=()=>chooser.close();
 chooser.onclick=e=>{if(e.target===chooser)chooser.close()};
 inStudio.append(chooser);
 function showLight(){
  $('switchLight').querySelector('span').textContent=light.name;
  $('switchLight').setAttribute('aria-label','Showroom lighting, '+light.name);
  stage.parentElement.dataset.light=light.mode;
  for(const b of chooser.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===light.mode))
 }
 for(const item of lights){
  const b=document.createElement('button');
  b.type='button';b.dataset.mode=item.mode;b.textContent=item.name;
  b.onclick=()=>{
   light=item;
   try{sessionStorage.setItem(lightKey,item.mode)}catch{}
   showLight();chooser.close();schedule()
  };
  chooser.append(b)
 }
 showLight();
 function pickLight(){chooser.showModal();chooser.querySelector('[aria-pressed=true]').focus()}
 let frame=0,timer,post,orbit={},drag,yaw=0,pitch=0,activeAsset='',lastKey='',photoKey='',model;
 let panels=0;
 const device=matchMedia('(max-width:760px)'),motion=device.matches?window.ringMotion(820,600):window.ringMotion(1060,790);
 window.studioGPU?.warm();
 root.querySelectorAll('i[data-i]').forEach(i=>i.outerHTML=svg(i.dataset.i));
 const tool=workspace?.textContent.replace('← ','')||'Workshop website';
 if(!website){
  $('makeForMe').firstChild.textContent='Open design tools ';
  root.querySelector('.tools .plain').innerHTML=svg('back')+(scope?'Back to workspace':'Design Studio');
  root.querySelector('.brand').setAttribute('aria-label',scope?'Back to workspace':'Design Studio');
  root.querySelector('[data-action="book"]').lastChild.textContent='Review';
  const tenant=document.documentElement.dataset.studioName;
  if(tenant)root.querySelector('.brand small').textContent=tenant;
 }
 $('types').innerHTML=Object.entries(categories).map(([key,title])=>'<button type="button" data-action="category" data-type="'+key+'"><svg class="icon" viewBox="0 0 32 32">'+drawings[key]+'</svg>'+title+'</button>').join('');
 function inform(message){
  const label=$('lxNote');label.textContent=message;label.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>label.hidden=true,2300)
 }
 function ring(c=current){
  const source=c.item,prev=source.model.c;
  const next={...prev,metal:c.metal,width:c.width};
  if(c.stone&&prev.gems[0]?.color!==c.stone){
   const nextStone={...prev.gems[0],color:c.stone};
   delete nextStone.name;
   next.gems=[nextStone,...prev.gems.slice(1)]
  }
  return {...source,model:{...source.model,c:next}}
 }
 function piece(c=current){
  const p={...c.p,metal:c.metal,[c.key]:c.width};
  if(c.stone!==orig().stone){
   const key=Object.keys(stones).find(k=>stones[k]===c.stone);
   if(key)p.stone=key
  }
  return p
 }
 function updateHeart(){
  const selected=current.type==='ring'?box.has(ring()):favourites.has(hashFor(piece()));
  saved.setAttribute('aria-pressed',String(selected));saved.setAttribute('aria-label',selected?'Remove from saved designs':'Save this design')
 }
 function save(){
  let add;
  if(current.type==='ring'){
   const item=ring();add=!box.has(item);
   if(!box.toggle(item))return
  }else{
   const p=piece(),token=hashFor(p);
   if(!token)return inform('Check the dimensions in the full editor.');
   add=!favourites.has(token);
   if(add&&favourites.size>=32)return inform('Remove one saved piece to make room.');
   if(!box.togglePiece(p))return
  }
  updateHeart();inform(add?(box.kept()?'Saved on this device':'Saved for this visit'):'Removed from saved designs')
 }
 function draw(quick=false){
  clearTimeout(post);
  const c=current,r=c.type==='ring',cw=canvas.clientWidth,ch=canvas.clientHeight;
  if(!cw||!ch||!canvas.isConnected)return;
  const key=[c.type,c.index,c.metal,c.stone,c.width].join('|');
  if(lastKey!==key){
   lastKey=key;orbit={};
   if(r){
    const {c:cfg,variant:v}=ring().model;
    model={cfg,v}
   }else{
    const p=piece();model={...toRing(p),p}
   }
  }
  // A Cycles render of this exact mesh covers initial paint only at its
  // matching material and pose. Every movement and edit uses real geometry.
  const artName=r&&!yaw&&!pitch&&light.mode==='softbox'&&orig().width===c.width&&orig().stone===c.stone&&art[c.item.id]?.[c.metal];
  $('reset').hidden=!(yaw||pitch);
  if(artName){
   if(activeAsset!==artName){
    activeAsset=artName;
    shot.onload=()=>{if(activeAsset===artName&&shot.getAttribute('src')===base+artName+'.webp'){photoKey=key;shot.hidden=false;canvas.style.visibility='hidden'}};
    shot.onerror=()=>{if(activeAsset===artName){activeAsset='';shot.hidden=true;canvas.style.visibility='visible'}};
    if(shot.getAttribute('src')!==base+artName+'.webp')shot.src=base+artName+'.webp';
    shot.alt=c.name+' · '+metals[c.metal];
    if(shot.complete&&shot.naturalWidth)shot.onload()
   }
   if(photoKey===key&&!shot.hidden)return
  }else activeAsset='';
  shot.hidden=true;canvas.style.visibility='visible';
  const [az,el,roll]=r?[.30,.55,-.2]:c.type==='bangle'?[.21,.54,-.13]:c.type==='pendant'?[.18,.105,-.022]:c.type==='nose'?[.76,.39,-.14]:c.p.style==='hoop'?[.44,.09,0]:c.p.style==='stud'?[.28,.09,0]:[.155,.08,.003];
  const pose={az:az+yaw,elev:clamp(el+pitch,-1.56,1.56),roll,zoom:1,light};
  const ratio=ch/cw;
  if(r&&quick&&window.studioGPU?.draw(canvas,model,pose,orbit,cw,ratio)){
   if(!drag)post=setTimeout(()=>draw(),180);
   return
  }
  const w=Math.round(Math.min(quick?motion.size:clamp(cw*Math.max(2,devicePixelRatio||1),800,1600),Math.sqrt(2400000/ratio)));
  const h=Math.round(w*ratio);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const start=performance.now();
  const meshes=r?undefined:pieceMeshes(model.p,model.cfg,model.v,quick);
  window.drawRing(canvas,model.cfg,model.v,{...pose,quick,orbit,meshes});
  if(quick){motion.sample(performance.now()-start);if(!drag)post=setTimeout(()=>draw(),180)}
 }
 function schedule(){
  if(frame)return;
  frame=requestAnimationFrame(()=>{frame=0;draw(true)})
 }
 const layout=new ResizeObserver(schedule);layout.observe(stage);
 function reset(){yaw=pitch=0;schedule()}
 function move(dx,dy){
  yaw-=dx*4.7/stage.clientWidth;
  pitch=clamp(pitch+dy*3/stage.clientHeight,-2,1);
  schedule()
 }
 stage.onpointerdown=e=>{if(e.isPrimary&&!e.button){stage.setPointerCapture(e.pointerId);drag=e}};
 stage.onpointermove=e=>{if(!drag||drag.pointerId!==e.pointerId)return;move(e.clientX-drag.clientX,e.clientY-drag.clientY);drag=e};
 stage.onlostpointercapture=()=>{drag=null;schedule()};
 stage.onkeydown=e=>{
  const offset={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];
  if(offset){e.preventDefault();move(...offset)}
 };
 function fonts(){
  return Object.entries(metals).filter(([k])=>k!=='red'||current.type==='ring').map(([k,n])=>
   '<button class="dot '+k+'" data-action="coat" data-alloy="'+k+'" title="'+n+'" aria-label="'+n+'" aria-pressed="'+(k===current.metal)+'"><i></i></button>').join('')
 }
 function refresh(){
  const c=current,r=c.type==='ring';
  viewState.resume={...c};
  if(website)root.querySelector('[data-action="book"]').lastChild.textContent=r?'Book a visit':'Workshops';
  inStudio.classList.toggle('editing',edit);
  for(const button of $('types').children)button.setAttribute('aria-pressed',String(button.dataset.type===c.type));
  $('featureCount').innerHTML=pad(c.index+1)+' <span>/ '+pad(rows[c.type].length)+'</span>';
  $('ringTitle').textContent=c.name;$('ringTitle').style.fontSize=c.name.length>13?'clamp(24px,3vw,42px)':'';
  $('tag').textContent=c.item?.package?c.item.package+' collection':'The '+names[c.type]+' collection';
  $('ringMetal').textContent=metals[c.metal]+' · '+fmt(c.width);
  $('edittext').textContent='Edit this '+names[c.type];
  $('advanced').hidden=!r;
  $('describeRing').innerHTML=r?svg('stars')+'Describe yours':svg('adjust')+'Advanced Designer';
  $('coats').innerHTML=fonts();
  $('intro').hidden=edit;$('editPanel').hidden=!edit;
  if(edit){
   const values={...colors};
   if(c.stone&&!Object.hasOwn(values,c.stone))values[c.stone]='Original';
   const gems=c.stone?'<div class="minihead row">Stone colour<span>'+values[c.stone]+'</span></div><div class="stones">'+Object.entries(values).map(([color,name])=>'<button class="dot stone" style="--gem:'+color+'" data-action="stone" data-stone="'+color+'" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(color===c.stone)+'"><i></i></button>').join('')+'</div>':'';
   $('editPanel').innerHTML='<div class="row"><button class="navbtn" aria-label="Cancel changes" data-action="cancel">'+svg('back')+'</button><h2>'+c.name.split(' · ')[0]+'</h2><button data-action="revert" class="plain">Reset</button></div>'+
    '<div class="minihead row"><label for="dimension">'+(c.label||'Band width')+'</label><span id="dimVal">'+fmt(c.width)+'</span></div><div class="track"><input id="dimension" type="range" min="'+(c.min??1.2)+'" max="'+(c.max??Math.max(9,c.width))+'" step="'+(c.step??.01)+'" value="'+c.width+'"></div>'+
    '<div class="minihead row">Metal<span>'+metals[c.metal]+'</span></div><div class="swatches">'+fonts()+'</div>'+gems+
    '<div class="editTools"><button class="line" data-action="detail">Full editor '+svg('diagonal')+'</button><button class="solid" data-action="done">Keep changes '+svg('tick')+'</button></div>';
   $('dimension').oninput=e=>{
    const next=Number(e.target.value),old=c.width;c.width=next;
    if(!r&&checkDesign(piece())){c.width=old;e.target.value=old;inform('That measurement does not fit the setting.');return}
    $('dimVal').textContent=fmt(c.width);viewState.resume={...c};schedule();updateHeart()
   }
  }
  updateHeart();schedule()
 }
 function choose(c){edit=false;current={...c};reset();refresh()}
 function go(n){const list=rows[current.type];choose(list[(current.index+n+list.length)%list.length])}
 function expand(){
  const large=inStudio.classList.toggle('expanded');$('zoomed').hidden=!large;
  stage.focus({preventScroll:true});schedule()
 }
 function open(action){
  if(current.type==='ring')return box.go(ring(),action);
  const p=piece(),hash=hashFor(p);
  if(!hash)return inform('Check the dimensions of this setting.');
  if(website&&(action==='commission'||action==='book')){
   location.assign(action==='commission'?'/custom-jewellery-sri-lanka/?piece='+encodeURIComponent(hash.slice(6))+'#enquire':'/ouroffers/');
   return
  }
  location.hash=hash
 }
 function surprise(){go(1+Math.floor(Math.random()*(rows[current.type].length-1)))}
 const actions={
  home:()=>{if(website)location.assign('/');else if(workspace)location.assign(workspace.href);else menu()},
  more:menu,expand,heart:save,prev:()=>go(-1),next:()=>go(1),reset,
  category:b=>choose(rows[b.dataset.type][0]),
  coat:b=>{current.metal=b.dataset.alloy;refresh()},
  stone:b=>{current.stone=b.dataset.stone;refresh()},
  edit:()=>{undo={...current};edit=true;refresh()},
  cancel:()=>choose(undo||current),revert:()=>{current={...orig()};reset();refresh()},
  done:()=>{edit=false;refresh()},detail:()=>open('client'),
  advanced:()=>open('designer'),
  describe:()=>current.type==='ring'?location.assign(editor('client',{ideas:1})):open('designer'),
  saved:()=>box.open(),light:pickLight,design:()=>{edit=false;refresh()},
  contact:()=>open(website?'commission':'designer'),book:()=>open(website?'book':'plan'),
  collection:()=>{location.hash='collection'}
 };
 listen(inStudio,'click',e=>{
  const button=e.target.closest('[data-action]');
  if(button)actions[button.dataset.action]?.(button)
 });
 listen(document,'keydown',e=>{
  if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
  if(inStudio.classList.contains('expanded'))expand();else if(edit)actions.cancel()
 });
 let pointer;
 const heading=$('ringTitle').parentElement;
 heading.style.touchAction='pan-y';
 heading.onpointerdown=e=>{if(e.isPrimary){pointer=e;heading.setPointerCapture(e.pointerId)}};
 heading.onpointerup=e=>{
  if(pointer?.pointerId!==e.pointerId)return;
  const dx=e.clientX-pointer.clientX;
  if(Math.abs(dx)>Math.max(34,Math.abs(e.clientY-pointer.clientY)*1.6))go(dx<0?1:-1);
  pointer=null
 };
 refresh();
 return {surprise,updateHeart,advanced:actions.advanced,restart:()=>choose(orig()),
  lightLabel:()=>light.name,light:pickLight,
  dispose(){signal.abort();cancelAnimationFrame(frame);clearTimeout(timer);clearTimeout(post);layout.disconnect();shot.onload=shot.onerror=null}
 }
}
