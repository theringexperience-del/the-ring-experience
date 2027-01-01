// Edit a separate draft. A null entry follows the global band measurements.
// Keep the eight positions in the same clockwise order as the bench diagram.
(()=>{
'use strict';
const names=['Top','Right shoulder','Right side','Lower right','Palm','Lower left','Left side','Left shoulder'];
const dims=['thickness','width'],ids={width:'zoneWidth',thickness:'zoneThickness'};
const limits=window.bandMeasurements;
const empty=()=>({width:Array(8).fill(null),thickness:Array(8).fill(null)});
const at=(c,k,i)=>c.zones?.[k][i]??c[k];
const changed=(c,i)=>dims.some(k=>at(c,k,i)!==c[k]);
const count=c=>names.filter((_,i)=>changed(c,i)).length;
function dimension(c,k){
 const values=names.map((_,i)=>at(c,k,i));
 const low=Math.min(...values),high=Math.max(...values);
 return low===high?String(low):low+'–'+high
}
function summary(c){
 return (window.Sculpt.has(c)?'Base ':'')+dimension(c,'width')+' × '+dimension(c,'thickness')+' mm'+(window.Sculpt.has(c)?' · Sculpted':'')
}
function entry(c){
 const n=count(c);
 const button=document.getElementById('shapeBand');
 button.classList.toggle('zEdited',n>0);
 for(const k of dims){
  const label=document.getElementById('n'+k).closest('label').firstElementChild;
  const name=n||window.Sculpt.has(c)?'Base '+k:k==='width'?'Band width':'Thickness';
  if(label.textContent!==name)label.textContent=name
 }
 document.getElementById('zoneStatus').textContent=n?n+' '+(n===1?'area':'areas')+' adjusted':'Width & thickness by area';
 button.title=n?summary(c):'Make parts of the band thicker, thinner, wider or narrower';
}
function control(k,I){
 const title=k==='thickness'?'Thickness':'Width',id=ids[k];
 const [lo,hi]=limits[k];
 const arrow='<path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" d="'+
  (k==='thickness'?'M28 3v17m-3-14 3-3 3 3m-6 11 3 3 3-3':'M3 20h20m-17-3-3 3 3 3m14 0 3-3-3-3')+'"/>';
 const icon='<svg viewBox="0 0 34 25" aria-hidden="true"><path fill="#ece3d6" stroke="#8e735d" stroke-width="1.1" d="M2 14V9C2 1 23 1 23 9V14Z"/>'+arrow+'</svg>';
 const step=(s,key)=>'<button type="button" data-zstep="'+k+'" data-increment="'+s+'" aria-label="'+(s>0?'Increase ':'Decrease ')+k+' by 0.1 mm">'+I(key)+'</button>';
 return '<div class="zCtrl"><label for="'+id+'">'+icon+title+'</label><div class="zNumber">'+step(-1,'minus')+
  '<span><input id="'+id+'" aria-label="'+title+' in this area" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" min="'+lo+'" max="'+hi+'" step=".01" required>mm</span>'+
  step(1,'plus')+'</div></div>'
}
// Project the same two rails or single profile used for the 3D model.
// From the side, a wider band can otherwise look almost identical.
function drawSection(ctx,view,model,head,index,size){
 const {dx,dy,scale}=view,pi=Math.PI;
 const a=(index>4?index-8:index)*pi/4;
 const sweep=window.bandSweep(model,head);
 if(Math.abs(a)<sweep.stop)return;
 const station=sweep.at(a);
 const sections=(station.rails===2?[-1,1]:[0]).map(rail=>Array.from({length:120},(_,i)=>{
  const [y,r]=sweep.point(pi*i/60);
  return [sweep.lateral(station,y,rail),-sweep.radius(a,station,y,r,rail)]
 }));
 const xy=sections.flat(),xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1]);
 const l=Math.min(...xs),r=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 const unit=size/280,bore=model.diameter/2*scale/unit;
 if(bore<32)return;
 const label=bore>=51;
 const k=Math.min(15,(bore*1.25-12)/(r-l),(bore*1.15-(label?27:11))/(bottom-top));
 const w=(r-l)*k,h=(bottom-top)*k;
 ctx.save();
 ctx.translate(dx,dy);ctx.scale(unit,unit);
 ctx.translate(-4,label?-12:-4);
 const fill=ctx.createLinearGradient(0,-h/2,0,h/2);
 const colours={yellow:['#fff3b9','#ebbd62','#b57b20'],red:['#ffdfcb','#df8067','#92371e'],rose:['#ffe3cc','#e7aa8d','#aa6a53']}[model.metal]||['#f7f8fa','#d9dbdd','#9a9fa3'];
 colours.forEach((c,i)=>fill.addColorStop(i/2,c));
 ctx.fillStyle=fill;ctx.strokeStyle='#756e66';ctx.lineWidth=1;
 for(const line of sections){
  ctx.beginPath();for(const [x,y] of line)ctx.lineTo((x-l)*k-w/2,(y-top)*k-h/2);
  ctx.closePath();ctx.fill();ctx.stroke()
 }
 function dimension(x,y,length,turn){
  ctx.save();ctx.translate(x,y);if(turn)ctx.rotate(pi/2);
  ctx.strokeStyle='#267466';ctx.lineCap='round';ctx.lineWidth=1.15;
  ctx.beginPath();ctx.moveTo(-length/2,0);ctx.lineTo(length/2,0);
  for(const sign of [-1,1]){
   const x=sign*length/2;
   ctx.moveTo(x,-2.3);ctx.lineTo(x,2.3);
  }
  ctx.stroke();ctx.restore()
 }
 dimension(0,h/2+7,w,false);dimension(w/2+7,0,h,true);
 if(label){
  ctx.fillStyle='#685b50';ctx.textAlign='center';ctx.font='12px Arial,sans-serif';
  ctx.fillText('Cross section',4,h/2+25)
 }
 ctx.restore()
}
function open({model,head,show,title,close,I,estimate,commit}){
 const $=id=>document.getElementById(id);
 const base={...model};delete base.zones;
 const original=estimate(base,head);
 const draft={...base,zones:model.zones?structuredClone(model.zones):empty()};
 const offset=()=> (8-selected)%8;
 const pins=names.map((name,i)=>{
  const t=i*Math.PI/4;
  return '<button type="button" data-zone="'+i+'" aria-label="'+(i+1)+' · '+name+'" style="left:'+(50+42*Math.sin(t))+'%;top:'+(50-42*Math.cos(t))+'%"><span>'+(i+1)+'</span></button>'
 }).join('');
 const n=count(model);
 let selected=n?names.findIndex((_,i)=>changed(model,i)):1;
 const split=!model.bare&&head===2;
 const silver=model.metal==='silver';
 show(title('Shape the band')+
  '<div class="zoneGrid"><div class="zStage"><div class="zViews"><button id="zoneMap" aria-pressed="true">'+I('side')+'Ring map</button><button id="zoneAngle" aria-pressed="false">'+I('rotate')+'3D view</button></div>'+
  '<div class="zWheel" id="zoneWheel"><canvas id="zoneRing" width="480" height="480" aria-label="Side view of the band"></canvas><div id="zonePins" role="group" aria-label="Band areas">'+pins+'</div></div>'+
  '<p id="zoneHint">Tap a number to shape that area.</p></div>'+
  '<div class="zEdit"><div class="zHead"><h3 id="zoneName"></h3><button id="zoneRevert" type="button" class="link">Reset area</button></div>'+
  '<div class="zNumbers">'+dims.map(k=>control(k,I)).join('')+'</div><div id="zoneError" role="alert" hidden></div>'+
  '<div class="zPair"><label id="zoneLink"><input type="checkbox" id="zoneMirror"><span id="zoneMirrorName"></span></label><span id="zoneAxis" hidden></span></div>'+
  '<div class="zPlan" aria-live="polite"><div class="zLine"><span>'+(silver?'Prepare 925 silver':window.alloyPlan?'Prepare '+model.karat+'K gold':'925 silver comparison')+'</span><strong id="zoneTotal"></strong></div>'+
  '<div class="zLine zChange"><span id="zoneBasis"></span><b id="zoneDelta"></b></div></div>'+
  '<p class="zNote" id="zoneNote"></p></div></div>'+
  '<div class="zFoot"><button id="zoneReset" class="link">'+I('reset')+'Reset all</button><div><button class="secondary" data-do="close">Cancel</button><button id="zoneApply" class="primary">Apply shape '+I('check')+'</button></div></div>','zoneDialog');
 const ring=$('zoneRing'),wheel=$('zoneWheel'),mirror=$('zoneMirror'),pinsEl=$('zonePins');
 const buttons=[...pinsEl.querySelectorAll('button')];
 const field=k=>$(ids[k]);
 const abs=Math.abs,pi=Math.PI;
 const motion=window.ringMotion(288);
 let frame=0,quality=0,preview=false,angle=false,drag,centre,az=0,elev=pi/2;
 function aim(){
  // In 3D, bring the selected section to the foreground.
  az=angle?selected*pi/4-.24:0;elev=angle?.57:pi/2;
 }
 function queue(quick=false){
  clearTimeout(quality);preview=quick;
  if(frame)return;
  frame=requestAnimationFrame(()=>{
   frame=0;
   if(!ring.isConnected)return;
   const size=preview?motion.size:568;
   if(ring.width!==size||ring.height!==size)ring.width=ring.height=size;
   const now=performance.now();
   const view=window.drawRing(ring,draft,head,{az,elev,quick:preview,orbit:drag?.orbit,roll:0,zoom:angle?1:.735});
   if(!angle&&view){
    const {dx,dy,scale}=view;
    centre=[dx/size,dy/size];
    // Mark the inside edge. Picking uses the rendered bore centre, even on
    // off-centre shapes with tall settings. The overlay never enters exports.
    const ctx=ring.getContext('2d');
    function accent(index,colour){
     const a=pi*index/4-pi/2;
     ctx.beginPath();ctx.arc(dx,dy,Math.max(3,draft.diameter*scale/2-size*.026),a-.28,a+.28);
     ctx.strokeStyle=colour;ctx.lineWidth=size*.012;ctx.lineCap='round';ctx.stroke()
    }
    drawSection(ctx,view,draft,head,selected,size);
    if(mirror.checked)accent(offset(),'#218274');
    accent(selected,'#95602c')
   }
   if(preview){
    motion.sample(performance.now()-now);
    if(!drag)quality=setTimeout(()=>queue(),140)
   }
  })
 }
 function error(){
  const key=dims.find(k=>!field(k).validity.valid);
  const invalid=!!key;
  $('zoneApply').disabled=invalid;
  $('zoneError').hidden=!invalid;
  if(key){
   const [lo,hi]=limits[key];
   $('zoneError').textContent='Enter '+key+' from '+lo+' to '+hi+' mm, with up to two decimal places.';
   $('zoneTotal').textContent='—';$('zoneBasis').textContent='Finish entering the measurement.';$('zoneDelta').textContent='';
  }
  return invalid?field(key):null;
 }
 function ready(){
  const bad=error();
  if(!bad)return true;
  bad.focus();bad.reportValidity();return false
 }
 function paint(){
  buttons.forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(i===selected));
   b.classList.toggle('zMarked',changed(draft,i));
   b.classList.toggle('zLinked',mirror.checked&&i===offset());
   b.title=names[i]+' · '+at(draft,'width',i)+' × '+at(draft,'thickness',i)+' mm';
  });
  $('zoneRevert').textContent=mirror.checked?'Reset pair':'Reset area';
  $('zoneRevert').disabled=!changed(draft,selected)&&!errorState();
  $('zoneReset').disabled=!count(draft)&&!errorState();
  for(const b of document.querySelectorAll('#modal [data-zstep]')){
   const k=b.dataset.zstep,dir=Number(b.dataset.increment);
   const n=RingDecimal.read(field(k));
   b.disabled=n!=null&&(dir>0?n>=limits[k][1]:n<=limits[k][0])
  }
  const bad=error();
  if(bad)return;
  const p=estimate(draft,head);
  $('zoneApply').disabled=!p.ok;
  if(!p.ok){
   $('zoneTotal').textContent='—';$('zoneBasis').textContent='Check the measurements.';$('zoneDelta').textContent='';
   return
  }
  const diff=p.total-original.total;
  $('zoneTotal').textContent='≈ '+p.total.toFixed(2)+' g';
  $('zoneBasis').textContent=count(draft)?'From '+original.total.toFixed(2)+' g before shaping':'Original band measurements';
  $('zoneDelta').textContent=abs(diff)<.0005?'':(diff<0?'−':'+')+abs(diff).toFixed(abs(diff)<.01?3:2)+' g';
  $('zoneNote').textContent=(p.needsMounting?'Weigh the setting separately. ':'')+
   (split&&selected===0?'The top is open. This adjusts the taper into both tips.':
    'Areas blend smoothly. Inside diameter stays '+draft.diameter+' mm.')+
   (draft.style!=='classic'||draft.outline||head?' Sizes apply before styling.':'');
 }
 function errorState(){return dims.some(k=>!field(k).validity.valid)}
 function select(i){
  selected=i;
  $('zoneName').innerHTML='<span>'+(i+1)+'</span>'+names[i];
  for(const k of dims){
   field(k).value=String(at(draft,k,i));RingDecimal.read(field(k))
  }
  const pair=i!==offset();
  $('zoneLink').hidden=!pair;$('zoneAxis').hidden=pair;
  $('zoneAxis').textContent=pair?'':i===4?'This area rests against the palm.':'This is the top of the ring.';
  $('zoneMirrorName').textContent='Match '+names[offset()].toLowerCase();
  if(!pair)mirror.checked=false;
  aim();paint();queue()
 }
 function choose(i){
  if(!ready())return;
  if(i!==selected)mirror.checked=false;
  select(i)
 }
 function update(k,n){
  if(drag)drag.orbit={};
  const value=n===base[k]?null:n;
  draft.zones[k][selected]=value;
  if(mirror.checked)draft.zones[k][offset()]=value;
 }
 for(const k of dims){
  field(k).oninput=()=>{
   const n=RingDecimal.read(field(k));
   if(n!=null)update(k,n);
   paint();if(n!=null)queue(true)
  };
  field(k).onkeydown=e=>{
   if(e.key==='Enter'){e.preventDefault();if(ready())field(k).blur()}
  }
 }
 document.querySelectorAll('#modal [data-zstep]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.zstep,el=field(k),delta=Number(b.dataset.increment)/10,[lo,hi]=limits[k];
  const value=RingDecimal.read(el)??at(draft,k,selected);
  el.value=String(Math.max(lo,Math.min(hi,Math.round((value+delta)*100)/100)));
  el.dispatchEvent(new Event('input',{bubbles:true}))
 });
 buttons.forEach((b,i)=>b.onclick=()=>choose(i));
 mirror.onchange=()=>{
  if(!ready()){mirror.checked=false;return}
  if(mirror.checked)for(const k of dims)draft.zones[k][offset()]=draft.zones[k][selected];
  paint();queue()
 };
 function setMode(toAngle){
  angle=toAngle;
  pinsEl.hidden=angle;
  wheel.classList.toggle('zOrbit',angle);
  $('zoneMap').setAttribute('aria-pressed',String(!angle));
  $('zoneAngle').setAttribute('aria-pressed',String(angle));
  $('zoneHint').textContent=angle?'Drag to rotate. Return to Ring map to pick an area.':'Tap a number to shape that area.';
  ring.setAttribute('aria-label',angle?'Rotate the ring with the arrow keys':'Side view of the band');
  ring.tabIndex=angle?0:-1;
  aim();queue()
 }
 $('zoneMap').onclick=()=>setMode(false);
 $('zoneAngle').onclick=()=>setMode(true);
 ring.onclick=e=>{
  if(angle||!centre)return;
  const bounds=ring.getBoundingClientRect();
  const x=(e.clientX-bounds.left)/bounds.width-centre[0],y=(e.clientY-bounds.top)/bounds.height-centre[1];
  if(Math.hypot(x,y)>.16)choose((8+Math.round(Math.atan2(x,-y)*4/pi))%8)
 };
 ring.onpointerdown=e=>{
  if(!angle||!e.isPrimary)return;
  clearTimeout(quality);
  drag={x:e.clientX,y:e.clientY,az,elev,orbit:{},id:e.pointerId};ring.setPointerCapture(e.pointerId)
 };
 ring.onpointermove=e=>{
  if(!angle||!drag||!e.isPrimary)return;
  az=drag.az-(e.clientX-drag.x)*.014;elev=Math.min(1.7,Math.max(-1.7,drag.elev+(e.clientY-drag.y)*.014));queue(true)
 };
 ring.onpointerup=ring.onpointercancel=ring.onlostpointercapture=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  drag=null;
  if(preview&&!frame)quality=setTimeout(()=>queue(),140)
 };
 ring.onkeydown=e=>{
  if(!angle||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='ArrowUp'||e.key==='ArrowDown')elev+=e.key==='ArrowUp'?-.2:.2;
  else az+=e.key==='ArrowLeft'?.2:-.2;
  queue(true)
 };
 $('zoneRevert').onclick=()=>{for(const k of dims)update(k,base[k]);select(selected)};
 $('zoneReset').onclick=()=>{draft.zones=empty();mirror.checked=false;select(selected)};
 $('zoneApply').onclick=()=>{
  if(!ready()||!window.validZones(draft.zones))return;
  // Remove redundant overrides, including those equal to a changed base.
  for(const k of dims)draft.zones[k]=draft.zones[k].map(n=>n===base[k]?null:n);
  const result=count(draft)?draft.zones:null;
  close();commit(result)
 };
 select(selected);
 return ()=>{clearTimeout(quality);cancelAnimationFrame(frame)}
}
window.BandEditor={entry,summary,open};
})();
