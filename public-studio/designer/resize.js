// A sizing session is a single reversible edit. Work on copies so closing
// never leaves the model, the recorded weight or the price in a partial state.
function sizeStones(){
 if(c.bare||invalidPlan())return;
 const head=currentHead(),gems=c.gems.map(g=>({...g})),draft={...c,gems,shoulderSpan:window.bandFootprint(c,head)};
 let index=0;
 const model=()=>({cfg:{...draft,gems:gems.map(g=>({...g}))},v:head});
 const slider=(id,label,unit,min,max,step)=>'<div class="szRow"><label for="'+id+'">'+esc(label)+'</label>'+
  '<div class="szValue"><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off" min="'+min+'" max="'+max+'" step="'+step+'" required><span>'+unit+'</span></div>'+
  '<div class="szSlide"><button type="button" data-by="-1" aria-label="Decrease '+esc(label)+'">'+I('minus')+'</button><input id="'+id+'Slide" aria-label="'+esc(label)+' slider" type="range" min="'+min+'" max="'+max+'" step="'+step+'"><button type="button" data-by="1" aria-label="Increase '+esc(label)+'">'+I('plus')+'</button></div></div>';
 show(title(tr('resize'))+'<div class="acStage"><canvas id="szLook" aria-label="Drag to rotate" tabindex="0"></canvas></div>'+
  '<section id="szScroll">'+(gems.length>1?'<select id="szSeat" aria-label="Choose stone">'+gems.map((g,i)=>'<option value="'+i+'">'+esc(RS.position(draft,i)+' · '+g.name)+'</option>').join('')+'</select>':'')+
  '<div class="szGroup"><label for="szPair">'+esc(tr('stonePair'))+'</label><output for="szPair" id="szPercent"></output>'+
  '<input type="range" min="60" max="180" step="1" value="100" id="szPair">'+
  '<small>'+I('lock')+esc(tr('fixedBand'))+' · Ø '+c.diameter+' · '+c.width+' × '+c.thickness+' mm</small></div>'+
  '<div id="szFields"></div><p id="szNote" role="status"></p></section>'+
  '<div class="acFoot"><button class="secondary" id="szReset">'+tr('restoreSize')+'</button><button class="primary" id="szApply">'+tr('useSize')+' '+I('check')+'</button></div>','resizeDialog');
 const seatPose=()=>({az:window.gemMounts(draft,head)[index].angle+.14,elev:.22,roll:0,zoom:.99});
 const spin=StudioDisplay.rotate($('szLook'),model(),seatPose());
 const fields=$('szFields'),pair=$('szPair');
 // The coupled slider works from an unrounded baseline, avoiding drift
 // after repeated moves. Editing one dimension sets a fresh baseline.
 let baseline;
 function baseSize(){
  const g=gems[index],s=g.mountScale||1,max=index?8:18;
  baseline={...g};
  pair.min=Math.min(100,Math.ceil(Math.max(60/s,100/g.width,100/g.length)-1e-8));
  pair.max=Math.max(100,Math.floor(Math.min(180/s,100*max/g.width,100*max/g.length)+1e-8));
  pair.value=100;$('szPercent').value='100%'
 }
 pair.oninput=()=>{
  const k=+pair.value/100,g=gems[index];
  $('szPercent').value=pair.value+'%';
  g.width=num(baseline.width*k);g.length=num(baseline.length*k);
  const scale=num((baseline.mountScale||1)*k);
  if(scale===1)delete g.mountScale;else g.mountScale=scale;
  if(k===1)Object.assign(g,baseline);
  else{delete g.beforeRound;delete g.depth}
  // Keep the focused slider alive while synchronising the exact fields.
  for(const [key,n] of [['szWidth',g.width],['szLength',g.length],['szScale',Math.round(scale*100)]]){
   const input=$(key);if(!input)continue;
   const range=$(key+'Slide');
   input.value=range.value=n;RingDecimal.read(input);
   const [minus,plus]=range.parentNode.querySelectorAll('button');
   minus.disabled=n<=+range.min;plus.disabled=n>=+range.max
  }
  check();spin.change(model())
 };
 function check(){
  const bad=fields.querySelector('input:invalid');
  pair.disabled=!!bad||+pair.min>=+pair.max;
  $('szApply').disabled=!!bad;
  if($('szSeat'))$('szSeat').disabled=!!bad;
  $('szNote').textContent=bad?bad.validationMessage:window.seatConcerns?.(draft,head)[0]||'';
  return !bad
 }
 function update(){
  if(fields.querySelector('input:invalid')){check();return}
  const g=gems[index],scale=+($('szScaleSlide').value)/100;
  const w=+$('szWidthSlide').value,l=$('szLength')?+$('szLengthSlide').value:w;
  if(g.length!==l||g.width!==w){delete g.beforeRound;delete g.depth}
  g.width=w;g.length=l;
  if(scale===1)delete g.mountScale;else g.mountScale=scale;
  baseSize();check();spin.change(model())
 }
 function build(){
  baseSize();
  const g=gems[index],round=g.shape==='round',max=index?8:18;
  fields.innerHTML=slider('szWidth',round?tr('stoneDiameter'):tr('width'),'mm',1,max,.01)+
   (round?'':slider('szLength',tr('stoneLength'),'mm',1,max,.01))+
   slider('szScale',tr('mountSize'),'%',60,180,1);
  for(const [id,initial] of [['szWidth',g.width],['szLength',g.length],['szScale',Math.round((g.mountScale||1)*100)]]){
   const field=$(id);if(!field)continue;
   const range=$(id+'Slide'),step=id==='szScale'?5:.1;
   const [minus,plus]=range.parentNode.querySelectorAll('button');
   function set(n,keepText=false){
    range.value=n;
    if(!keepText){field.value=range.value;RingDecimal.read(field)}
    minus.disabled=+range.value<=+range.min;plus.disabled=+range.value>=+range.max
   }
   set(num(initial));
   // Keep the long axis at least as large as the short axis. A round stone
   // has a single diameter and never develops an oval footprint.
   function change(n,keepText=false){
    set(n,keepText);
    const other=id==='szWidth'?'szLength':id==='szLength'?'szWidth':null;
    if(other&&$(other)&&$(other).validity.valid&&(id==='szWidth'?n>+$(other+'Slide').value:n<+$(other+'Slide').value)){
     $(other+'Slide').value=n;$(other).value=n;RingDecimal.read($(other));
     const [a,b]=$(other+'Slide').parentNode.querySelectorAll('button');
     a.disabled=n<=1;b.disabled=n>=max
    }
    update()
   }
   field.oninput=()=>{
    const n=RingDecimal.read(field);
    if(n===null||!field.validity.valid){check();return}
    change(n,true)
   };
   field.onkeydown=e=>{if(e.key==='Enter')field.blur()};
   range.oninput=()=>change(+range.value);
   for(const button of [minus,plus])button.onclick=()=>change(num(clamp(+range.value+step*Number(button.dataset.by),+range.min,+range.max)))
  }
  check()
 }
 if($('szSeat'))$('szSeat').onchange=e=>{index=+e.target.value;build();spin.change(model(),seatPose())};
 $('szReset').onclick=()=>{gems[index]={...c.gems[index]};build();spin.change(model())};
 $('szApply').onclick=()=>{
  if(!check())return;
  if(!window.collectionModel({c:draft,variant:head})){toast('Check each measurement before saving.');return}
  if(JSON.stringify(gems)!==JSON.stringify(c.gems)){
   c=draft;delete c.mounting;rack=null;liveField=null;redraw()
  }
  close()
 };
 build()
}
// Design examples are part of the offline kit. Only the design is applied,
// preserving the client's diameter and engraving. Other rings stay untouched.
function naturalCollection(){
 const items=[41,42,43,44,45,46,47,48,49,50].map(n=>window.starterDesign('sample-'+n)).filter(Boolean);
 const row=(item,i)=>'<button data-natural="'+i+'"><canvas width="264" height="166"></canvas><strong>'+esc(item.title.split(' · ')[0])+'</strong><small>'+esc(item.title.split(' · ')[1])+'</small></button>';
 show(title(tr('natural'))+'<p>'+tr('designCopy')+'</p><div class="natCards">'+items.slice(0,7).map(row).join('')+'</div><h3>'+tr('otherSettings')+'</h3><div class="natCards">'+items.slice(7).map((it,i)=>row(it,i+7)).join('')+'</div>','naturalDialog');
 const targets=Array.from(modal.querySelectorAll('[data-natural]'));
 targets.forEach((b,i)=>b.onclick=()=>{
  const ref=fillModel(items[i].model);
  ref.c.diameter=c.diameter;
  if(c.engraving)ref.c.engraving=c.engraving;
  placeRing(ref);close();redraw();edShowStep(0)
 });
 (async()=>{
  for(const [i,button] of targets.entries()){
   if(!button.isConnected)return;
   const {c:cfg,variant:v}=items[i].model;
   await StudioDisplay.exportView(button.firstElementChild,{cfg,v},{az:.13,elev:.38,roll:-.09,zoom:.98,quick:true},{current:()=>button.isConnected})
  }
 })().catch(()=>{})
}
