(()=>{
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
const icons={
 sculpt:'M9 14 18.7 3.4a1.9 1.9 0 0 1 2.7 2.7L11 16.8M4 16c1.2-4 5.4-3.1 6.5-.9C12 19 8 21 2 21c1.6-1.3 1.6-3.3 2-5Z',
 undo:'M9 6l-6 6 6 6M3 12h10a7 7 0 0 1 7 7',redo:'M15 6l6 6-6 6M21 12H11a7 7 0 0 0-7 7',
 present:'M3 4h18v13H3zM8 21h8M12 17v4',
 pen:'M12 19l7-7-7-7-9-2 2 9 7 7ZM3 3l6 6M15 16l2 2 4-4-2-2M9 10a1.5 1.5 0 1 1 3 0 1.5 1.5 0 1 1-3 0',
 bookmark:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9.2 9a2.9 2.9 0 1 1 4.5 2.4c-1.4.8-1.7 1.3-1.7 2.6M12 17h.01',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7.5h.01',
 image:'M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h8M3 17l4-4 3 3 4-5 5 5M9 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0M18 3v6M15 6h6',
 upload:'M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 15v2',
 arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',close:'M6 6l12 12M6 18 18 6',
 expand:'M14 4h6v6M10 20H4v-6m16-10-6 6m-4 4-6 6',
 gem:'M3 9l5-6h8l5 6-9 12L3 9Zm0 0h18M12 3 8 9l4 12 4-12-4-6',
 edit:'M3 21l5-1L21 7l-4-4L4 16l-1 5ZM14 6l4 4',
 cube:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
 top:'M2 10h6v4H2v-4ZM16 10h6v4h-6M16 12a4 6 0 1 1-8 0 4 6 0 1 1 8 0',
 side:'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0M8 2h8l-1 4H9z',
 sliders:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 check:'M4 12l5 5L20 6',print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
 round:'M3 18v-3a9 9 0 0 1 18 0v3z',flat:'M3 7h18v11H3z',knife:'M3 18v-5l9-8 9 8v5z',
 rotate:'M9 6c-4 .6-7 2.8-7 6 0 4 4 6 10 6s10-2 10-6c0-3-2-5-6-6M6 3l3 3-3 3M12 9v6',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7'
};
function I(n){return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[n]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=I(el.dataset.i));
const variants=['Full bezel','Claw basket','Split shank','Beaded halo'];
const metals={yellow:'Yellow gold',silver:'Silver',rose:'Rose gold',white:'White gold',red:'Red gold'},purities={yellow:'14k yellow gold',rose:'14k rose gold',red:'14k red gold',white:'14k white gold',silver:'925 sterling silver'};
const finishes={polished:'Polished',satin:'Satin',hammered:'Hammered',brushed:'Brushed'},profiles={round:'Round',flat:'Flat',knife:'Knife edge'};
const shapes=window.ringCuts,cutLabel=window.cutName;
const stones=[['Blue sapphire','#1648a1'],['Ruby','#b6173c'],['Emerald','#118965'],['Diamond','#e8eef4'],['Yellow sapphire','#dfa321'],['Amethyst','#833ba7'],['Garnet','#942637'],['Aquamarine','#51bad5'],['Moonstone','#b7d7ef'],['Opal','#b4e4d5'],['Blue topaz','#399cc7'],['Spinel','#b33254'],['Spessartite','#f77f1a'],['Cat’s eye','#9a955a'],['Pearl','#f6efda']];
const newRing=()=>({style:'classic',width:2.4,thickness:1.6,diameter:17.3,profile:'round',finish:'polished',metal:'silver',karat:14,gems:[{name:stones[0][0],shape:'oval',length:8,width:6,color:stones[0][1]}]});
const views=['Angle','Top','Side'], viewData=[{az:.45,elev:.58,roll:.13},{az:0,elev:0,roll:0},{az:0,elev:Math.PI/2,roll:0}];
const ranges=window.bandMeasurements;
const sizeRanges={width:ranges.width,thickness:ranges.thickness,diameter:ranges.diameter};
const cap=s=>s[0].toUpperCase()+s.slice(1),pad=n=>String(n).padStart(2,'0'),round=n=>Math.round(n*10)/10,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let c=newRing(),view=0,mode='home',v=0,canvasRun=0,projectLabel='',notes='',saved=[],currentSteps=[];
const modal=$('modal'),scope=document.body.dataset.scope||'local',client=document.body.dataset.client==='true';


const dims=g=>g.length+' × '+g.width+' mm';
const marks={9:375,10:417,14:585,18:750,22:916};
const profileName=a=>a.style==='rope'?'Round strands':profiles[a.profile];
function metalName(a){
 const mark=a.goldStandard==='marked'&&a.metal!=='silver'?' · '+marks[a.karat]+'/1,000':'';
 return purities[a.metal].replace('14k',String(a.karat||14)+'k')+mark
}
const summary=()=>styleName()+' · '+metalName(c)+' · '+finishes[c.finish]+' · '+BandEditor.summary(c)+' · Ø '+c.diameter+' mm';
function stoneLabels(model=c,head=currentHead()){
 if(model.bare)return [];
 const layout=window.gemMounts(model,head);
 return model.gems.map((g,i)=>{
  const {degrees,offset,shift}=layout[i];
  return [RS.position(model,i),g.name,i?RS.accent(g,head,model):'',g.mountScale&&g.mountScale!==1?'Setting '+Math.round(g.mountScale*100)+'%':'',cutLabel(g.shape)+(g.dome&&g.shape!=='cabochon'?' dome':''),dims(g),g.depth?g.depth+' mm deep':'',
   degrees+'°',g.seatAngle!=null?'Seat '+g.seatAngle+'°':'',g.incline?'Incline '+g.incline+'°':'',g.rise?'Lift '+g.rise+' mm':'',g.ridge?'Ridge '+g.ridge+' mm':'',offset?num(Math.abs(offset))+' mm '+(offset>0?'right':'left'):'',shift?num(Math.abs(shift))+' mm '+(shift>0?'up':'down'):''].filter(Boolean).join(' · ')
 })
}
function engravingLabel(c){
 const mark=c.engraving;
 return mark?.text||mark?.mark?[mark.text&&'“'+mark.text+'”',mark.text&&({serif:'Classic',script:'Italic',sans:'Modern'})[mark.style],mark.mark==='fingerprint'&&'Fingerprint motif'].filter(Boolean).join(' · '):''
}
window.designCaption={stoneLabels,profileName,metalName,engravingLabel};
function canvas(w,h){let t=document.createElement('canvas');t.width=w;t.height=h;return t}
function put(t,img){t.width=img.width;t.height=img.height;t.getContext('2d').putImageData(new ImageData(img.data,img.width,img.height),0,0)}
const stoneCache=new WeakMap();
function stoneTile(t,g){
 if(stoneCache.has(g)&&g!==editing){t.width=t.height=168;t.getContext("2d").drawImage(stoneCache.get(g),0,0);return}
 let d=g.length/g.width,w=Math.round(145/Math.max(1,d)),h=Math.round(145*Math.min(1,d));
 let f=canvas(1,1);put(f,gemFace(g,144,0));t.width=168;t.height=168;
 let p=t.getContext('2d');p.translate(84,84);p.rotate(g===editing&&$('gemTurn')?Number($('gemTurn').value)*Math.PI/180:.3);p.beginPath();
 for(let i=0;i<=128;i++){let [x,y]=stoneOutline(g,i*Math.PI/64);p.lineTo(w*x*.5,-h*y*.5)}
 p.closePath();p.clip();p.drawImage(f,-w/2,-h/2,w,h);if(g!==editing)stoneCache.set(g,t);
}
function textureTiles(){
 for(let t of $('finishes').querySelectorAll('canvas')){
 let finish=t.dataset.tile,w=t.width=150,h=t.height=65,p=t.getContext('2d'),img=p.createImageData(w,h);
 let M={yellow:[216,167,85],silver:[178,178,177],white:[204,198,188],rose:[221,147,111],red:[211,105,78]}[c.metal];
 let seed=1147;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 for(let j=0;j<h;j++){
 let z=rnd()*42-21;
 for(let i=0;i<w;i++){
  let n=(i+j*.38)/w,b=finish==='polished'?75*Math.cos(6*n-3.2)+31*Math.sin(16*n-3)-22:finish==='brushed'?z+33*Math.cos(n*6-3)+rnd()*34-14:finish==='satin'?rnd()*60-28+28*Math.cos(n*6-3):0;
  for(let k=0;k<3;k++)img.data[(i+j*w)*4+k]=M[k]+b;
  img.data[(i+j*w)*4+3]=255;
 }}
 p.putImageData(img,0,0);
 if(finish==='hammered')for(let j=-12;j<90;j+=14)for(let i=-9;i<174;i+=16){
  let x=i+rnd()*13,y=j+rnd()*10,r=9+rnd()*7,q=p.createLinearGradient(x-r,y-r,x+r,y+r);
  q.addColorStop(0,'rgba(60,24,0,.46)');q.addColorStop(.42,'rgba(255,255,220,.61)');q.addColorStop(1,'rgba(70,36,12,.45)');p.fillStyle=q;p.beginPath();p.ellipse(x,y,r,r*.82,rnd()*3,0,Math.PI*2);p.fill()
 }
 }}
function fit(k){const t=$('r'+k);if(t)t.style.setProperty('--pct',100*(t.value-t.min)/(t.max-t.min)+'%')}
const R=window.RingReference;
const organicStyles=['flow','melt','tide','pebble'];
let collectionMode='settings',lastBand='classic',sizeUnit='diameter',activeHead=null;
const inFlow=()=>collectionMode==='natural';
const styleName=(model=c)=>R.styles[R.design(model.style)];
function shapedCopy(model,style){
 if(model.style===style)return model;
 // Copy on write so browsing alternatives never mutates undo snapshots.
 const contours={...model.contours},key=R.design(model.style),cfg={...model,style},saved={};
 for(const k of ['outline','sweep','flare']){
  if(model[k]!=null)saved[k]=model[k];
  delete cfg[k];
  if(contours[style]?.[k]!=null)cfg[k]=contours[style][k]
 }
 if(Object.keys(saved).length)contours[key]=saved;else delete contours[key];
 delete contours[style];
 if(Object.keys(contours).length)cfg.contours=contours;else delete cfg.contours;
 return cfg
}
// Keep the four alternatives in place while choosing between them. Preserve
// the photographed shank's contour even after trying a different silhouette.
let rack=null;
function arranged(model=c){
 if(!inFlow()&&!model.bare)return null;
 const group=inFlow()?'natural':'bands',shape=R.design(model.style);
 if(rack?.group===group&&rack.styles.includes(shape))return rack;
 const styles=inFlow()?organicStyles.slice():[0,1,2,3].map(i=>R.design(optionFor(i,model).style));
 return {group,styles,original:shape,outline:model.outline,sweep:model.sweep,flare:model.flare}
}
function concept(i,model=c){
 const row=arranged(model);
 const head=row?currentHead():i;
 let cfg=row?shapedCopy(model,row.styles[i]):model;
 if(row&&row.styles[i]===row.original&&cfg!==model&&!model.contours?.[row.original]){
  for(const k of ['outline','sweep','flare'])if(row[k]!=null)cfg[k]=row[k]
 }
 // A physical setting weight is only valid for its own setting.
 if(head!==currentHead()&&(cfg.mounting!=null||cfg.setting)){cfg={...cfg};delete cfg.mounting;delete cfg.setting}
 return {cfg,v:head,name:row?styleName(cfg)+(inFlow()?'':' band'):RS.label(cfg,head)}
}
function selectedIndex(){
 const row=arranged();
 return row?row.styles.indexOf(R.design(c.style)):currentHead()
}
function applyDesign(i){
 const row=arranged(),{cfg,v:head}=concept(i),rebuild=cfg.setting!==c.setting;
 if(i!==selectedIndex()){rack=row;if(!c.bare)activeHead=head}
 v=head;
 if(cfg!==c){
  c=cfg;bandControls();
  $('mounting').value=c.mounting||'';
  $('stylesQuick').innerHTML=styleIcon(R.design(c.style))+styleName()+' · 14 bands '+I('sliders');
  if(c.ref)photoDeck();
 }
 settingsButtons();if(rebuild)gallery();
 headerWeight();savedCounts();highlight();
 if(client)updateStage();
 return head
}
function highlight(){
 const pick=selectedIndex();
 for(const b of document.querySelectorAll('#variants .designName')){
  const index=+b.dataset.v,selected=pick===index;
  b.setAttribute('aria-pressed',String(selected));
  const card=b.closest('.card');
  card.classList.toggle('matched',selected);
  if(client){
   const pick=card.querySelector('.cta');
   if(pick.dataset.do!==(selected?'preview':'selectDesign')){
    pick.dataset.do=selected?'preview':'selectDesign';
    pick.innerHTML=(selected?'View in 3D ':'Choose design ')+I('arrow')
   }
  }
  card.querySelector('.chip').innerHTML=selected?I('check')+'Chosen':pad(ordered().indexOf(index)+1)+(c.ref&&!inFlow()&&!c.bare&&index===c.match?' · Photo':'')
 }
 $('mobileSummary').textContent=[metalName(c),finishes[c.finish],c.bare?styleName()+' band':c.gems.length===1?c.gems[0].name:c.gems.length+' stones'].join('  ·  ')
}
function chooseCollection(which){
 if(which===collectionMode)return;
 rack=null;
 if(which==='natural'){
  if(!organicStyles.includes(c.style)){lastBand=R.design(c.style);c=shapedCopy(c,'flow')}
 }else if(organicStyles.includes(c.style)){c=shapedCopy(c,lastBand)}
 collectionMode=which;redraw()
}
function collectionsUI(){
 $('familyChoice').innerHTML='<div class="switch"><button data-do="collection" data-k="settings" aria-pressed="'+!inFlow()+'">'+(c.bare?'Classic bands':'Settings')+'</button><button data-do="collection" data-k="natural" aria-pressed="'+inFlow()+'">'+styleIcon('flow')+'Natural flow</button></div><button class="ringBare" data-do="bare" aria-pressed="'+!!c.bare+'">'+(c.bare?I('check'):'')+'Band only</button>';
 $('styleOptions').innerHTML=inFlow()&&!c.bare?'<label>Setting <select id="naturalSetting" aria-label="Natural flow setting">'+settingOptions()+'</select></label>':'';
 if($('naturalSetting'))$('naturalSetting').onchange=e=>changeSetting(e.target.value);
 $('conceptNote').textContent=client?'Tap a ring to inspect it. Choose a design to edit it.':inFlow()?'Choose a flowing shape. Each design has its own silver estimate.':'Tap a ring to rotate it or open the making guide.';
}
// Keep one canonical diameter. Switching units alone never alters the model.
const usSizes=ranges.usSizes;
const num=(n,p=2)=>Number(Number(n).toFixed(p));
const grams=x=>Number.isFinite(x)?x.toFixed(2)+' g':'—';
const planCache=new Map();
function silverFor(cfg,head){
 const model=cfg.metal==='silver'?cfg:{...cfg,metal:'silver',mounting:0};
 const {width,thickness,diameter,profile,style,bare,turn,outline,flare,sweep,mounting,allowance,assay,gems}=model;
 const key=JSON.stringify([head,model.setting,model.shoulderSpan,model.twist,model.liquid,model.nestCurve,model.widthCurve,width,thickness,diameter,profile,style,bare,turn,outline,flare,sweep,model.zones,model.sculpt,mounting,allowance,assay,gems.map(g=>[g.width,g.length,g.angle,g.shape,g.edge,g.traceCut,g.turn,g.side,g.mount,g.shift,g.offset,g.depth,g.dome,g.mountScale,g.rise,g.incline,g.clawTurn,g.ridge,g.photoSeat,g.seatAngle,g.seatWidth,g.nest,!!g.texture])]);
 if(!planCache.has(key)){
  if(planCache.size>=48)planCache.delete(planCache.keys().next().value);
  planCache.set(key,window.silverPlan(model,head))
 }
 return planCache.get(key)
}
function measurementFields(){
 $('planInputs').innerHTML=['width','thickness'].map((k,i)=>{
  const [min,max]=sizeRanges[k];
  return '<label class="planField"><span>'+(i?'Thickness':'Band width')+'</span><span class="sInput"><input type="text" autocomplete="off" spellcheck="false" step=".01" min="'+min+'" max="'+max+'" id="n'+k+'" data-measure="'+k+'" value="'+c[k]+'" inputmode="decimal" required>mm</span></label>'
 }).join('')+'<label class="planField"><span>Finger size</span><span id="sizeInput" class="sInput"></span></label>';
 $('sizeUnit').value=sizeUnit;
 $('allowance').value=c.allowance??10;$('mounting').value=c.mounting||'';$('assay').value=String(c.assay||999);
 $('settingField').hidden=c.bare||c.metal!=='silver';
 sizeField()
}
function sizeField(){
 if(sizeUnit==='us'){
  const closest=usSizes.find(([,d])=>d===num(c.diameter,3));
  $('sizeInput').innerHTML='<select aria-label="US ring size" id="usSize">'+(closest?'':'<option value="">Ø '+num(c.diameter,3)+' mm</option>')+usSizes.map(([n,d])=>'<option value="'+d+'" '+(closest?.[0]===n?'selected':'')+'>US '+n+'</option>').join('')+'</select>';
  $('usSize').onchange=()=>{if($('usSize').value){c.diameter=+$('usSize').value;refresh();sizeField()}};
 }else{
  const circ=sizeUnit==='circ',[min,max]=circ?ranges.circumference:ranges.diameter;
  $('sizeInput').innerHTML='<input type="text" autocomplete="off" spellcheck="false" aria-label="'+(circ?'Inside circumference':'Inside diameter')+'" required inputmode="decimal" step="'+(circ?'.01':'.001')+'" min="'+min+'" max="'+max+'" data-measure="diameter" id="ndiameter" value="'+(circ?num(c.diameter*Math.PI):num(c.diameter,3))+'">mm'
 }
}
function currentHead(){return c.bare?0:activeHead??c.match??0}
function invalidMeasurement(){
 return Array.from($('sizing').querySelectorAll('input')).find(el=>{
  if(el.closest('[hidden]'))return false;
  RingDecimal.read(el);return !el.validity.valid
 })
}
let weightTimer;
function headerWeight(typing=false){
 clearTimeout(weightTimer);
 BandEditor.entry(c);
 $('sculptBand').classList.toggle('scEdited',window.Sculpt.has(c));
 const goldView=client&&c.metal!=='silver';
 const p=client?metalFor(c,currentHead()):silverFor(c,currentHead());
 const bad=invalidMeasurement();
 $('badMeasure').hidden=!bad&&!!p.ok;
 if(bad||!p.ok){
  const label={width:'Band width',thickness:'Thickness',diameter:'Finger size',allowance:'Extra metal',mounting:'Setting weight'};
  const partial=bad&&bad===document.activeElement&&(!bad.value||/^\d*\.$/.test(bad.value)||(/^\d+$/.test(bad.value)&&+bad.value<+bad.min));
  $('badMeasure').classList.toggle('typing',!!partial);
  $('badMeasure').textContent=partial?(['width','thickness'].includes(bad.dataset.measure)?'Enter millimetres, for example 1.3 or 1,3.':'Finish entering the measurement to see the estimate.'):
   bad?(label[bad.dataset.measure]||'Measurement')+' · '+bad.validationMessage:'Check the measurements.';
  $('quickSilver').hidden=true;$('weightMath').textContent='';$('sizing').classList.add('invalid');
  document.querySelectorAll('#variants .cardGrams').forEach(el=>el.textContent='Check dimensions');return
 }
 $('quickSilver').hidden=false;$('sizing').classList.remove('invalid');
 if(goldView){
  $('weightDetails').hidden=true;$('moreSilver').setAttribute('aria-expanded','false');$('moreSilver').innerHTML='Breakdown '+I('plus')
 }
 $('sizeHelper').textContent=(c.width===2.4&&c.thickness===1.6&&c.diameter===17.3?'Check fit  ·  ':'')+'Ø '+num(c.diameter,3)+' mm inside  ·  '+num(c.diameter*Math.PI,1)+' mm around'+(c.width>4?'  ·  Check with a wide sizer':'');
 if(client){
  $('moreSilver').hidden=goldView;
  $('settingField').hidden=true;
  $('silverTitle').textContent=goldView?metalName(c)+' · to prepare':'Prepare 925 silver';
  $('silverTotal').textContent='≈ '+grams(p.total);
  $('silverSub').textContent=massLabel(c)+' ≈ '+grams(p.band)+(p.hasStones?' · Settings ≈ '+grams(p.mounting):'')+' · '+p.allowance+'% extra';
  $('silverNote').textContent=metalExclusions(c,p);
  $('silverNote').hidden=!$('silverNote').textContent
 }else{
 $('silverTitle').textContent=c.metal==='silver'?(p.needsMounting?'925 silver for band':'Prepare 925 silver'):'925 comparison';
 $('silverTotal').textContent='≈ '+grams(p.total);
 $('silverSub').textContent=(c.bare?styleName()+' band':(inFlow()?styleName()+' · ':'')+RS.label(c,currentHead()))+' · '+(window.Sculpt.has(c)?p.band.toFixed(3)+' g':grams(p.band))+' finished band';
 $('silverNote').textContent=[c.metal!=='silver'?'Silver comparison only. The model is '+metals[c.metal].toLowerCase()+'.':'',p.needsMounting?'Weigh any additional metal separately.':'',p.shaped?'Allow for offcuts.':''].filter(Boolean).join(' ');
 $('silverNote').hidden=!$('silverNote').textContent;
 }
 if(!goldView){
 $('fineGram').textContent=p.fine.toFixed(3)+' g';$('copperGram').textContent=p.copper.toFixed(3)+' g';$('fineLabel').textContent=p.assay+' silver';
 $('weightMath').textContent=grams(p.stock)+' stock + '+grams(p.extra)+' extra'+(p.mounting?' + '+grams(p.mounting)+' setting':'')+(p.length!=null?' · About '+p.length.toFixed(1)+' mm of strip':' · Allow more for sheet offcuts.');
 $('weightsExtra').textContent=p.shaped?'Width and thickness are the base dimensions. The estimate follows the shaped band.':'Your strip estimate uses the entered band dimensions.';
 }
 // Update the chosen estimate synchronously. Defer the three alternative
 // integrations during fast typing, especially for hand-sculpted bands.
 if(typing&&client){
  document.querySelectorAll('#variants .cardGrams').forEach(el=>el.textContent=+el.dataset.index===selectedIndex()?'≈ '+grams(p.total)+' to prepare':'…');
  weightTimer=setTimeout(cardWeights,105)
 }else cardWeights()
}
function cardWeights(){
 if(client)return backgroundCards();
 document.querySelectorAll('#variants .cardGrams').forEach(el=>{
   const {cfg,v}=concept(+el.dataset.index),s=silverFor(cfg,v);
   if(client){el.textContent=s.ok?'≈ '+grams(s.band)+' band':'Check size';return}
   el.textContent=s.ok?(cfg.metal==='silver'?'≈ ':'925 ≈ ')+grams(s.total)+(s.needsMounting?' band':cfg.metal==='silver'?' 925':''):'Check size'
 });
}
$('sizeUnit').onchange=e=>{sizeUnit=e.target.value;sizeField();headerWeight()};
$('sizing').oninput=e=>{
 const t=e.target,k=t.dataset.measure;
 if(!k)return;
 let n=t.tagName==='INPUT'?RingDecimal.read(t):+t.value;
 if(!t.validity.valid||n===null&&t.required){headerWeight();return}
 if(k==='diameter'&&sizeUnit==='circ')n=ranges.fromCircumference(n);
 if(n===null)n=0; // An empty optional setting weight means no added weight.
 c[k]=n;
 if(['allowance','mounting','assay'].includes(k)){headerWeight();savedCounts();return}
 refresh(95)
};
$('sizing').addEventListener('focusout',e=>{
 if(e.target.dataset.measure&&!e.target.validity.valid)headerWeight()
});
$('sizing').onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.measure)e.target.blur()};
// History lives only during the current job. Share immutable photo and
// texture data between snapshots. A typed measurement is one undo step.
let trail=[],position=-1,restoring=false,liveField=null;
function clearTrail(){
 trail=[];position=-1;liveField=null;rack=null;
 clearFrames()
}
function checkpoint(){
 if(restoring||mode!=='home')return;
 const key=JSON.stringify([activeHead,collectionMode,compact(c),rack]);
 const prev=trail[position];
 const button=document.activeElement,field=button?.dataset?.measure||button?.dataset?.measureSlider?button:null;
 if(!prev||key!==prev.key||prev.cfg.ref!==c.ref||prev.cfg.trace?.mask!==c.trace?.mask){
  const snapshot={key,cfg:{...c,gems:c.gems.map(g=>({...g})),trace:c.trace?{...c.trace,slots:c.trace.slots.map(s=>({...s}))}:undefined},head:activeHead,group:collectionMode,band:lastBand,rack};
  if(!field||field!==liveField||position===0)position++;
  trail[position]=snapshot;trail.length=position+1;
  const limit=client?80:18;
  if(trail.length>limit){trail.shift();position--}
  liveField=field
 }
 historyControls();if(client)consultChanged();
}
function compact(model){
 const {ref,trace,gems,...base}=model;
 return {...base,trace:trace?{...trace,mask:undefined}:null,gems:gems.map(({tile,texture,...g})=>g)}
}
function historyControls(){
 $('undo').disabled=position<=0;
 $('redo').disabled=position>=trail.length-1
}
function stepBack(direction){
 const item=trail[position+direction];if(!item)return;
 position+=direction;restoring=true;liveField=null;
 const {cfg}=item;
 c={...cfg,gems:cfg.gems.map(g=>({...g}))};
 if(cfg.trace)c.trace={...cfg.trace,slots:cfg.trace.slots.map(s=>({...s}))};
 collectionMode=item.group;activeHead=item.head;lastBand=item.band;rack=item.rack;
 try{redraw()}finally{restoring=false;historyControls();if(client)consultChanged();}
}
$('sizing').addEventListener('focusout',()=>{liveField=null});
document.addEventListener('keydown',e=>{
 if(mode!=='home'||modal.open||e.target.closest('input,select,textarea,[contenteditable]')||!(e.ctrlKey||e.metaKey)||e.altKey)return;
 if(e.key.toLowerCase()==='z'){e.preventDefault();stepBack(e.shiftKey?1:-1)}
});
$('moreSilver').onclick=()=>{
 const d=$('weightDetails');
 if(!d.hidden&&invalidPlan())return;
 d.hidden=!d.hidden;
 $('moreSilver').setAttribute('aria-expanded',String(!d.hidden));
 $('moreSilver').innerHTML='Breakdown '+I(d.hidden?'plus':'minus')
};
function invalidPlan(){
 if(client&&guided&&typeof edInvalid==='function'){const f=edInvalid();if(f){f.focus();f.reportValidity();return true}}
 const bad=invalidMeasurement();
 if(bad){
  if(bad.closest('#weightDetails'))$('weightDetails').hidden=false;
  bad.focus();bad.reportValidity();return true
 }
 return false
}
function optionFor(i,model=c){
 if(!model.bare||!i)return model;
 const style=R.design(model.style),others={
 flow:['melt','tide','pebble'],melt:['tide','pebble','flow'],tide:['pebble','flow','melt'],pebble:['flow','melt','tide'],
 classic:['dome','ridge','twist'],taper:['dome','wave','chevron'],dome:['classic','signet','taper'],
 ridge:['classic','twist','rope'],twist:['double','rope','wave'],wave:['chevron','twist','taper'],
 double:['twist','rope','ridge'],chevron:['wave','taper','double'],signet:['dome','ridge','classic'],rope:['twist','double','classic']
 };
 let cfg={...model,style:others[style][i-1]};delete cfg.outline;delete cfg.sweep;delete cfg.flare;
 return cfg;
}
function modelName(i,model=c){return model.bare?styleName(optionFor(i,model))+' band':RS.label(model,i)}
function ordered(){if(inFlow())return [0,1,2,3];const first=c.bare?0:c.match;return [0,1,2,3].sort((a,b)=>(b===first)-(a===first))}
function styleIcon(key){
 return '<svg class="styleMark" viewBox="0 0 96 40" aria-hidden="true"><path d="'+R.forms[key]+'" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
}
function profileControls(){
 const rope=c.style==='rope',field=$('profiles');
 field.innerHTML=rope?'<small class="gmRope">'+I('lock')+' Rope uses round strands.</small>':
  Object.entries(profiles).map(([k,name])=>'<button data-do="profile" data-k="'+k+'" aria-pressed="'+(k===c.profile)+'">'+I(k)+name+'</button>').join('')
}
function bandControls(){
 profileControls();
 $('bandMenu').innerHTML='<button class="bandOpen" data-do="styles">'+styleIcon(R.design(c.style))+'<span><strong>'+styleName()+'</strong><small>'+(c.outline?(c.ref?'Photo contour':'Custom shoulders'):'Explore 14 band designs')+'</small></span>'+I('sliders')+'</button>';
 $('bare').setAttribute('aria-pressed',!!c.bare);
 $('orientation').hidden=!!c.bare||c.gems[0].shape==='round';
 $('orientation').innerHTML=['Upright','East–west'].map((x,i)=>'<button data-do="turn" data-v="'+(90*i)+'" aria-pressed="'+(window.gemAngle(c,0)===i*90)+'">'+x+'</button>').join('');
}
function stylePicker(){
 let pendingShape=c,style=R.design(c.style),profile=c.outline?.slice(),sweep=c.sweep,flare=c.flare;
 const measured=c.trace?.outline;
 let preview;
 show(title('Band design')+'<p class="sub">Choose the outer shape of the band.</p><div id="styleGrid">'+Object.entries(R.styles).map(([k,n])=>''+(k==='flow'?'<h3 class="flowLabel">Natural flow</h3>':'')+'<button '+(organicStyles.includes(k)?'data-fluid ':'')+'data-style="'+k+'">'+styleIcon(k)+n+'</button>').join('')+'</div><div id="shapeNote" class="sub"></div><details><summary>Adjust the shoulders</summary><div class="line contourLine"><h3>Base width pattern</h3><button class="link" id="restoreCurve">'+(measured?'Use photo contour':'Reset shape')+'</button></div><div id="curves"></div><div id="shapeCompare"></div></details><div class="foot"><button class="secondary" id="presetShape">Reset shape</button><button class="primary" id="styleOK">Apply design '+I('check')+'</button></div>','styleDialog');
 if(client){
  modal.querySelector('.sub').replaceWith(Object.assign(document.createElement('canvas'),{id:'bandPreview',tabIndex:0}));
  $('bandPreview').setAttribute('aria-label','Band preview. Drag to rotate or use the arrow keys.');
  preview=StudioDisplay.rotate($('bandPreview'),concept(selectedIndex()),{...stage.angle})
 }
 const update=()=>{
  modal.querySelectorAll('[data-style]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.style===style));
  $('shapeNote').textContent=R.describe[style];
  const standard={...c,style,outline:null,sweep,flare:null,zones:null,sculpt:null};
  const values=profile||Array.from({length:9},(_,i)=>{
   if(['twist','rope','double'].includes(style))return 1;
   return clamp(window.bandSection(standard,0,Math.PI*(i-4)/8).width/c.width,.55,2.2)
  });
  const sliders=[['Left',2],['Crown',4],['Right',6]];
  $('curves').innerHTML=sliders.map(([label,index])=>'<label>'+label+' <output>'+(values[index]*c.width).toFixed(1)+' mm</output><input aria-label="'+label+' width ratio" type="range" min="0.55" max="2.2" step="0.01" value="'+values[index]+'" data-curve="'+index+'"></label>').join('')+'<label>Sweep <output>'+(sweep??(style==='wave'?clamp(c.width*1.2,1.9,3.4):0)).toFixed(1)+' mm</output><input aria-label="Sweep" id="bandSweep" type="range" min="-4" max="4" step=".1" value="'+(sweep??(style==='wave'?clamp(c.width*1.2,1.9,3.4):0))+'"></label>';
  function sample(){
   preview?.change({cfg:{...c,style,outline:profile,sweep,flare},v:currentHead()});
   const pts=(profile||values).map((n,i)=>[i*35+10,35+(sweep??(style==='wave'?clamp(c.width*1.2,1.9,3.4):0))*2*Math.sin(i*Math.PI/4),n*10]);
   $('shapeCompare').innerHTML='<svg aria-label="Width pattern from left shoulder to right" viewBox="0 0 300 70"><polygon points="'+pts.map(([x,y,r])=>x+','+(y-r)).concat(pts.reverse().map(([x,y,r])=>x+','+(y+r))).join(' ')+'" fill="#d8b986" stroke="#866538"/></svg>';
  }
  $('curves').oninput=e=>{
   const el=e.target,i=+el.dataset.curve;
   if(el.id==='bandSweep')sweep=+el.value;
   else{
    flare=undefined;profile=profile||values.slice();profile[i]=+el.value;
    for(let j=1;j<9;j+=2)profile[j]=(profile[j-1]+profile[j+1])/2;
   }
   el.previousElementSibling.textContent=(el.id==='bandSweep'?sweep:c.width*profile[i]).toFixed(1)+' mm';sample()
  };
  sample()
 };
 function editedShape(){
  const next={...pendingShape,style};delete next.outline;delete next.sweep;delete next.flare;
  if(profile)next.outline=profile.slice();
  if(sweep!==undefined)next.sweep=sweep;
  if(flare!==undefined)next.flare=flare;
  return next
 }
 modal.querySelectorAll('[data-style]').forEach(b=>b.onclick=()=>{
  if(style===b.dataset.style)return;
  pendingShape=shapedCopy(editedShape(),b.dataset.style);
  style=pendingShape.style;profile=pendingShape.outline?.slice();sweep=pendingShape.sweep;flare=pendingShape.flare;
  update()
 });
 $('restoreCurve').onclick=()=>{profile=measured?.slice();sweep=flare=undefined;update()};
 $('presetShape').onclick=()=>{profile=null;sweep=flare=undefined;update()};
 $('styleOK').onclick=()=>{
  if(!organicStyles.includes(c.style)&&organicStyles.includes(style))lastBand=R.design(c.style);
  rack=null;c=editedShape();collectionMode=organicStyles.includes(style)?'natural':'settings';
  close();redraw()
 };update()
}
function photoDeck(){
 $('stylesQuick').innerHTML=styleIcon(R.design(c.style))+styleName()+' · 14 bands '+I('sliders');
 
}

function settingsButtons(){
 $('allSettings').hidden=$('rsExplore').hidden=!!c.bare;
 if(!c.bare){
  $('allSettings').innerHTML=I('gem')+RS.label(c,currentHead())+' · '+RS.items.length+' settings';
  $('allSettings').onclick=$('rsExplore').onclick=settingPicker
 }
}
function header(){
 settingsButtons();
 bandControls();
 
 $('gems').innerHTML=c.bare?'<p class="sub">No stones. Add one to fit a setting.</p>':c.gems.map((g,i)=>'<button data-do="editGem" data-v="'+i+'" class="gemItem"><canvas></canvas><span><strong>'+(c.gems.length>1?RS.position(c,i)+' · ':'')+esc(g.name)+'</strong><small>'+cutLabel(g.shape)+(g.dome&&g.shape!=='cabochon'?' dome':'')+' · '+dims(g)+(i?' · '+RS.accent(g,currentHead(),c):'')+'</small></span>'+I('edit')+'</button>').join('');
 $('gems').querySelectorAll('canvas').forEach((t,i)=>stoneTile(t,c.gems[i]));
 if(!client&&!c.bare){
  $('gems').insertAdjacentHTML('beforeend','<button id="cpOpen" class="link">'+I('gem')+'Stone cuts &amp; height</button>');
  $('cpOpen').onclick=()=>cutPicker()
 }
 $('add').hidden=!c.bare&&c.gems.length>=7;
 if($('gemLayout')){
  $('gemLayout').hidden=!!c.bare;
  $('gemLayout').onclick=()=>{if(!invalidPlan())arrangeStones()}
 }
 $('metals').innerHTML=Object.entries(metals).map(([k,name])=>'<button class="option" data-do="metal" data-k="'+k+'" aria-pressed="'+(k===c.metal)+'"><i class="swatch '+k+'"></i>'+name+'</button>').join('');
 $('purity').innerHTML=c.metal==='silver'?'925 sterling':'<select aria-label="Gold purity" id="karat">'+selectOptions({'9':'9k gold','10':'10k gold','22':'22k gold','14':'14k gold','18':'18k gold'},String(c.karat||14))+'</select>';if($('karat'))$('karat').onchange=e=>{c.karat=+e.target.value;updateGoldStandard();refresh()};
 updateGoldStandard();
 measurementFields();
 if($('finishes').dataset.metal!==c.metal){
 $('finishes').dataset.metal=c.metal;
 $('finishes').innerHTML=Object.entries(finishes).map(([k,name])=>'<button class="option" data-do="finish" data-k="'+k+'" aria-pressed="'+(k===c.finish)+'"><canvas data-tile="'+k+'"></canvas>'+name+'</button>').join('');
 textureTiles()
 }else for(const b of $('finishes').children)b.setAttribute('aria-pressed',String(b.dataset.k===c.finish));
}
function updateGoldStandard(){
 $('gmStandard')?.remove();
 if(c.metal==='silver'||![10,14,22].includes(c.karat))return;
 $('metals').insertAdjacentHTML('afterend','<label id="gmStandard">Gold content<select id="goldStandard"><option value="nominal">'+c.karat+'/24</option><option value="marked">'+marks[c.karat]+'/1,000</option></select></label>');
 $('goldStandard').value=c.goldStandard||'nominal';
 $('goldStandard').onchange=e=>{c.goldStandard=e.target.value;refresh()}
}
function card(i,j){
 if(j===undefined){
  const {name}=concept(i);
  if(client)return '<article class="card"><button class="visual" data-do="preview" data-v="'+i+'" aria-label="Inspect '+name+' in 3D"><canvas width="648" height="456" id="card'+i+'"></canvas><span class="chip"></span><span class="expand">'+I('expand')+'</span></button><div class="line caption"><button class="designName" data-do="selectDesign" data-v="'+i+'" aria-label="Choose '+name+'"><h4>'+esc(name)+'</h4><small class="cardGrams" data-index="'+i+'"></small></button><button class="cta" data-do="preview" data-v="'+i+'">View in 3D '+I('arrow')+'</button></div></article>';
 }
  
}
// Keep the active camera and the comparison canvases alive throughout a
// consultation. A measurement edit must never replace the user's focal point.
let stage,stageView,stageKey;
function showChosen(){
 $('workStage').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
function updateStage(){
 const i=selectedIndex(),design=concept(i);
 const key=JSON.stringify([compact(design.cfg),design.v]);
 $('workName').textContent=design.name;
 if(!stage){
  stage=StudioDisplay.rotate($('workRing'),design,pose(i));
  $('homeView').onclick=()=>stage.reset();
  $('workOpen').onclick=()=>{if(!invalidPlan())view3d(selectedIndex(),true,{...stage.angle})};
 }else if(key!==stageKey||view!==stageView){
  stage.change(design,view!==stageView||stageKey===null?pose(i):undefined)
 }
 stageKey=key;stageView=view
}
// Both editor modes run the same consultation. Only the authenticated
// response contains the additional workshop module.
let studioExtras;
const deskRole=undefined;
const guided=client&&(deskRole?new URLSearchParams(location.search).get('advanced')!=='1':location.pathname.replace(/\/$/,'')==='/studio/client');
const phone=matchMedia(client?'(max-width:760px), (max-height:520px)':'(max-width:760px)');
function placeStage(){
 if(!client||guided)return;
 const work=$('workStage');
 if(phone.matches&&$('design').classList.contains('editing'))$('panel').prepend(work);
 else ($('edTray')||$('sizing')).before(work);
}
if(client)phone.addEventListener('change',()=>{placeStage();layoutDock()});
let cardMarkup;
function gallery(){
 if(guided){refresh();return}
 collectionsUI();photoDeck();
 const markup=ordered().map(i=>card(i)).join('');
 if(markup!==cardMarkup){
  cardMarkup=markup;
  const list=$('variants'),old=[...list.querySelectorAll('canvas')];
  list.innerHTML=markup;
  for(const t of old)$(t.id)?.replaceWith(t)
 }
 $('views').innerHTML=views.map((x,i)=>'<button data-do="view" data-v="'+i+'" aria-pressed="'+(view===i)+'">'+I(['cube','top','side'][i])+x+'</button>').join('');
 refresh()
}
const nextFrame=()=>new Promise(r=>requestAnimationFrame(r));
function pose(i){
 if(view===1)return {...viewData[1],zoom:.95};
 if(view===2)return viewData[2];
 // Open a traced pair facing the viewer, with the points in the same
 // half of the frame as in the reference. Links only hold geometry.
 if(!c.bare&&c.gems.length===2&&c.gems.every(g=>g.shape==='pear'&&g.photoSeat)){
  const down=c.gems.every(g=>g.angle>90&&g.angle<270);
  return {az:0,elev:down?-.34:.34,roll:0,zoom:.96}
 }
 if(client&&!c.bare&&c.gems.length>=3)return {az:.22,elev:.422,roll:.19,zoom:.94};
 if(client&&i===0&&!c.bare)return {az:-.405,elev:.433,roll:-.16,zoom:.95};
 if(inFlow()&&c.bare)return {az:.26,elev:.46,roll:-.225,zoom:.94};
 return [{az:.45,elev:.565,roll:.11},{az:-.43,elev:.596,roll:-.08},{az:.39,elev:.65,roll:.24},{az:-.4,elev:.58,roll:-.19}][i]
}
// Render off the UI thread on browsers that support a local worker and OffscreenCanvas.
// One job is in flight, with only the newest set of inputs retained.
let painter=null,queue=[],frameTask,watchdog;
// At most twelve recent renders (three angles × four concepts). Do not
// retain raw photo data or duplicate colour textures in cache keys.
const frames=new Map();
function clearFrames(){
 for(const entry of frames.values())entry.width=0;
 frames.clear()
}
const displayed=new WeakMap();
function rememberFrame(item){
 displayed.set(item.t,item.key);
 if(frames.size>=12){
  const first=frames.keys().next().value;
  frames.get(first).width=0;frames.delete(first)
 }
 const image=canvas(item.w,item.h);
 image.getContext('2d').drawImage(item.t,0,0);
 frames.set(item.key,image)
}
function cached(item){
 if(displayed.get(item.t)===item.key){item.t.dataset.ready='yes';return true}
 const image=frames.get(item.key);
 if(!image)return false;
 frames.delete(item.key);frames.set(item.key,image);
 item.t.width=item.w;item.t.height=item.h;
 item.t.getContext('2d').drawImage(image,0,0);
 item.t.dataset.ready='yes';displayed.set(item.t,item.key);
 return true
}
function queueCards(run){
 if(guided)return;
 const model={...c,ref:undefined,trace:undefined,gems:c.gems.map(g=>({...g,tile:undefined}))};
 const small=matchMedia('(max-width:520px)').matches;
 const w=small?390:client?528:660,h=Math.round(w*.694);
 const pick=selectedIndex();
 queue=ordered().sort((a,b)=>(b===pick)-(a===pick)).map(i=>{
  const {cfg,v}=concept(i,model),options=pose(i);
  const {allowance,assay,mounting,...image}=compact(cfg);
  const key=JSON.stringify([image,v,options,w,h]);
  return {run,t:$('card'+i),model:cfg,i:v,options,w,h,key}
 }).filter(item=>!cached(item));
 drawNext()
}
function drawOnMainThread(){
 if(!painter)return;
 clearTimeout(watchdog);
 painter.onmessage=painter.onerror=painter.onmessageerror=null;
 painter.terminate();painter=null;
 if(frameTask?.run===canvasRun)queue.unshift(frameTask);
 frameTask=null;drawNext()
}
function startPainter(){
 if(guided)return;
 if(!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap)return;
 const code='const window=self;\n'+$('facets').textContent+'\n'+$('renderer').textContent+
 '\nself.onmessage=function(e){const {w,h,model,i,options}=e.data;const t=new OffscreenCanvas(w,h);drawRing(t,model,i,options);const image=t.transferToImageBitmap();self.postMessage(image,[image])}';
 let url;
 try{
   url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   painter=new Worker(url);
   painter.onmessage=e=>{
     clearTimeout(watchdog);
     const item=frameTask;
     try{
       if(item?.run===canvasRun&&item.t.isConnected){
         item.t.width=item.w;item.t.height=item.h;
         item.t.getContext('2d').drawImage(e.data,0,0);
         item.t.dataset.ready='yes';rememberFrame(item)
       }
     }catch{return drawOnMainThread()}
     finally{try{e.data?.close?.()}catch{}}
     frameTask=null;drawNext()
   };
   painter.onmessageerror=drawOnMainThread;
   painter.onerror=e=>{e.preventDefault();drawOnMainThread()}
 }catch{drawOnMainThread()}finally{if(url)URL.revokeObjectURL(url)}
}
function drawNext(){
 if(frameTask||!queue.length)return;
 const job=frameTask=queue.shift();
 if(painter){
   const {t,run,key,...payload}=job;
   watchdog=setTimeout(drawOnMainThread,8000);
   try{painter.postMessage(payload)}catch{drawOnMainThread()}
   return
 }
 requestAnimationFrame(()=>{
   try{
     if(job.run===canvasRun&&job.t.isConnected){
       job.t.width=job.w;job.t.height=job.h;
       drawRing(job.t,job.model,job.i,client?{...job.options,quick:true}:job.options);
       job.t.dataset.ready='yes';rememberFrame(job)
     }
   }catch{
     job.t.dataset.ready='error';
     toast('Could not draw this ring. Tap its preview to retry.')
   }finally{frameTask=null;drawNext()}
 })
}
let timer;
function markCards(){
 $('variants').querySelectorAll('canvas').forEach(el=>el.dataset.ready=displayed.has(el)?'updating':'pending')
}
function refresh(delay=0){
 if(client)updateStage();
 if(!delay)highlight();
 headerWeight(!!delay);
 savedCounts();let run=++canvasRun;clearTimeout(timer);queue=[];
 markCards();
 if(delay)timer=setTimeout(()=>queueCards(run),delay);
 else queueCards(run)
}
function redraw(){header();gallery()}
let toastTimer;
function toast(s){
 let t=$('toast');if(modal.open)modal.append(t);else document.body.append(t);
 t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>t.classList.remove('show'),3400);
}
function show(html,style='normal'){
 disposeGuide();
 if($('toast'))document.body.append($('toast'));
 if(modal.contains($('file')))document.body.append($('file'));
 modal.className=style;modal.innerHTML=html;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function close(){modal.close()}
modal.addEventListener('close',()=>{if(modal.open)return;disposeGuide();disposeGuide=()=>{};review=editing=null;if(modal.contains($('file')))document.body.append($('file'));if($('toast'))document.body.append($('toast'));modal.innerHTML=''});
modal.addEventListener('click',e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)close()}});
const closeBtn='<button class="closeX" data-do="close" aria-label="Close">'+I('close')+'</button>';
function title(s){return '<div class="line dialogTitle"><h2>'+s+'</h2>'+closeBtn+'</div>'}
function action(k,name,icon,style='primary'){return '<button data-do="'+k+'" class="'+style+'">'+(icon?I(icon):'')+name+'</button>'}
function photoURL(src){return new Promise((r,no)=>{let img=new Image();img.onload=()=>r(img);img.onerror=()=>no(Error('This image could not be opened. Try a JPEG, PNG or WebP.'));img.src=src})}
function pack(config){
 const packed={...config,gems:config.gems.map(({texture,textureId,...g})=>g)};
 if(packed.bare){delete packed.setting;delete packed.mounting}
 return packed
}
async function unpack(raw){
 let config=structuredClone(raw);
 for(let g of config.gems)if(g.tile){
   let im=await photoURL(g.tile),t=canvas(im.width,im.height),p=t.getContext('2d');p.drawImage(im,0,0);
   g.texture=p.getImageData(0,0,t.width,t.height);g.textureId=Math.random();
 }
 return config
}
function signature(x){return JSON.stringify(pack(x))}
// Reject unrelated images first. Avoid serializing megabytes of base64
// four times per measurement (and once per previously saved design).
function lookup(model,i){
 let key;
 function comparable(m){
  const x=compact(m);if(x.bare){delete x.setting;delete x.mounting}x.gems.forEach(g=>delete g.textureId);
  return JSON.stringify(x)
 }
 return saved.findIndex(({variant,c:a})=>{
  if(variant!==i||a.width!==model.width||a.thickness!==model.thickness||a.diameter!==model.diameter||
    a.style!==model.style||a.ref!==model.ref||a.trace?.mask!==model.trace?.mask||
    a.gems.length!==model.gems.length||a.gems.some((g,j)=>g.tile!==model.gems[j].tile))return false;
  key??=comparable(model);return comparable(a)===key
 })
}
function findSaved(i){return lookup(c,i)}
function savedCounts(){
 checkpoint();
 if(client)return;
 $('count').textContent=saved.length||'';
 document.querySelectorAll('#variants .fav').forEach(b=>{
 const design=concept(+b.dataset.v);let active=lookup(design.cfg,design.v)>=0;b.setAttribute('aria-pressed',active);b.setAttribute('aria-label',(active?'Saved · ':'Save ')+design.name);b.title=active?'Edit saved design':'Save design'
 })
}

function home(){
 mode='home';if(client)return;$('collection').hidden=true;$('design').hidden=false;$('saved').classList.remove('current');$('designer').classList.add('current')
}

function download(blob,name){
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000)
}
let editing=null,fileTarget=null,review=null;

function selectOptions(list,now){return Object.entries(list).map(([k,s])=>'<option value="'+k+'" '+(k===now?'selected':'')+'>'+s+'</option>').join('')}
function arrangeStones(index=0,part){
 if(c.bare||!c.gems.length)return gemEditor(0);
 disposeGuide=window.GemLayout.open({model:c,head:currentHead(),index,part,show,title,I,modal,close,esc,commit:(gems,head,setting,promoted,resized,span)=>{
  delete c.mounting;
  if(!gems.length){
   c.bare=true;c.gems=newRing().gems;v=activeHead=0;
   for(const key of ['setting','match','turn','shoulderSpan','trace'])delete c[key]
  }else{
   c.gems=gems;c.turn=gems[0].turn??c.turn??0;
   if(resized)delete c.trace;
   if(promoted){
    v=activeHead=head;
    if(setting)c.setting=setting;else delete c.setting;
    delete c.shoulderSpan;delete c.match
   }
   if(span)c.shoulderSpan=span
  }
  rack=null;redraw()
 },edit:i=>gemEditor(i)})
}
function seatName(model,i){
 if(!i)return 'centre';
 if(model.gems[i])return window.gemSide(model.gems[i],i);
 const left=model.gems.filter((g,j)=>j&&window.gemSide(g,j)==='left').length;
 return 2*left<=model.gems.length-1?'left':'right'
}
function seatLabel(model,i){
 return model.gems[i]?RS.position(model,i):RS.position({gems:[...model.gems,{side:seatName(model,i)}]},i)
}
// Browse silhouettes without rendering two dozen complete models. Each tile
// uses the same girdle as the selected stone in the interactive preview.
function cutTile(shape){
 const prism=shape==='prism'||shape==='crystal';
 const w=shape==='baguette'||prism?10:['round','princess','trillion','triangle','heart','octagon'].includes(shape)?18:14;
 const P=Array.from({length:120},(_,i)=>{
  const [x,y]=window.stoneOutline(shape,i*Math.PI/60);
  return [Math.round(w*x*10)/10,-Math.round(18*y*10)/10]
 });
 const outline=P.join(' ');
 let lines='';
 if(prism)lines='M0 -13V13M0-13L'+P[20]+'M0-13L'+P[100]+'M0 13L'+P[40]+'M0 13L'+P[80];
 else if(shape==='cabochon')lines='M-9 -3Q-9 -11 -3 -13';
 else if(shape!=='rough'){
  const corners=window.cutPolygon(shape)?.length||8;
  for(let i=0;i<corners;i++){
   const [x,y]=P[i*120/corners];
   lines+='M'+[x,y]+'L'+[x*.55,y*.55]
  }
 }
 return '<button type="button" data-cut="'+shape+'"><svg viewBox="-21 -21 42 42" aria-hidden="true"><polygon points="'+outline+'"/>'+
  (prism||shape==='cabochon'||shape==='rough'?'':'<polygon points="'+outline+'" transform="scale(.55)"/>')+
  '<path d="'+lines+'"/></svg>'+cutLabel(shape)+'</button>'
}
function cutPicker(index=0){
 if(c.bare||invalidPlan())return;
 const head=currentHead(),gems=c.gems.map(g=>({...g})),draft={...c,gems,shoulderSpan:window.bandFootprint(c,head)};
 if(!gems[index])index=0;
 const model=()=>({cfg:{...draft,gems:gems.map(g=>({...g}))},v:head});
 show(title('Stone cut')+
  '<div id="cpView"><canvas id="cpRing" aria-label="Drag to rotate the ring" tabindex="0"></canvas><span id="cpLabel"></span></div>'+
  (gems.length>1?'<select id="cpSeat" aria-label="Choose stone">'+gems.map((g,i)=>'<option value="'+i+'">'+esc(RS.position(c,i)+' · '+g.name)+'</option>').join('')+'</select>':'')+
  '<div class="gmTabs"><button id="cpShapes" aria-pressed="true">Shapes · '+shapes.length+'</button><button id="cpFine" aria-pressed="false">Fit &amp; height</button></div>'+
  '<div id="cpBody"><div id="cpGrid">'+shapes.map(cutTile).join('')+'</div><div class="gmLevels" id="cpFit" hidden></div></div>'+
  '<div class="gmBottom"><button class="secondary" id="cpReset">Reset</button><button class="primary" id="cpApply">Apply '+I('check')+'</button></div>','cutSheet');
 const pose=()=>({az:window.gemMounts(draft,head)[index].angle+.02,elev:.23,roll:0,zoom:1.04});
 const spin=StudioDisplay.rotate($('cpRing'),model(),pose());
 disposeGuide=()=>spin.dispose();
 const grid=$('cpGrid'),fit=$('cpFit');
 function summary(){
  const g=gems[index];
  $('cpLabel').textContent=cutLabel(g.shape)+' · '+dims(g);
  spin.change(model())
 }
 function controls(){
  const g=gems[index],seat=window.gemMounts(draft,head)[index];
  const inset=seat.kind==='channel'||seat.kind==='flush',ridge=['prism','crystal'].includes(g.shape)&&!g.dome;
  const claws=index&&seat.kind?['claw','six'].includes(seat.kind):head===1||['splitClaw','splitSix'].includes(seat.kind);
  const sliders=[['angle','Rotation',0,359,1,seat.degrees,'°'],['depth','Depth',.1,17.99,.01,seat.h+seat.crown,' mm']];
  if(ridge)sliders.push(['ridge','Ridge',.1,6,.01,seat.crown,' mm']);
  if(!inset)sliders.push(['rise','Lift',0,3,.01,g.rise||0,' mm'],['incline','Incline',-20,20,1,g.incline||0,'°']);
  if(claws){
   sliders.push(['mountScale','Claw size',60,180,1,Math.round((g.mountScale||1)*100),'%']);
   if(window.prongAngles(g,seat.kind).some(t=>!window.pointGuard(g,t)))
    sliders.push(['clawTurn','Claw turn',-30,30,1,g.clawTurn||0,'°'])
  }
  fit.innerHTML=sliders.map(([k,label,min,max,step,value,unit])=>'<label>'+label+'<input type="range" aria-label="'+label+'" id="cp-'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output></output></label>').join('')+
   '<p class="gmFine">'+(inset?'Flush and channel settings stay level with the band. ':claws&&window.guardAngles(g).length?'Tip guards stay on the points. ':'')+'Confirm dimensions with your jeweller.</p>';
  function sync(){
   if(ridge)$('cp-ridge').max=g.depth?Math.max(.1,Math.min(6,Math.floor(g.depth*90)/100)):6;
   for(const [k,,,,,,unit] of sliders){
    const input=$('cp-'+k),label=input.value+unit;
    input.nextElementSibling.textContent=label;input.setAttribute('aria-valuetext',label)
   }
  }
  for(const [k] of sliders)$('cp-'+k).oninput=e=>{
   const n=+e.target.value;
   g[k]=k==='mountScale'?n/100:n;
   if(k==='angle'){g.turn=n===90?90:0;if(!index)draft.turn=g.turn}
   if(k==='ridge'&&!g.depth){$('cp-depth').value=window.gemMounts(draft,head)[index].h+n}
   if(k==='depth'&&ridge&&g.ridge)g.ridge=Math.max(.1,Math.min(g.ridge,Math.floor(n*90)/100));
   sync();summary()
  };
  sync()
 }
 function select(jump){
  const g=gems[index];
  for(const button of grid.children)button.setAttribute('aria-pressed',String(button.dataset.cut===g.shape));
  if(jump)grid.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest'});
  controls();summary()
 }
 function tab(fine){
  fit.hidden=!fine;grid.hidden=fine;
  $('cpShapes').setAttribute('aria-pressed',String(!fine));$('cpFine').setAttribute('aria-pressed',String(fine));
  if(fine)$('cpBody').scrollTop=0;else select(true)
 }
 grid.onclick=e=>{
  const shape=e.target.closest('[data-cut]')?.dataset.cut,g=gems[index],source=c.gems[index];
  if(!shape||shape===g.shape)return;
  if(shape==='round'){g.beforeRound={width:g.width,length:g.length};g.width=g.length}
  else if(g.shape==='round'&&g.beforeRound){Object.assign(g,g.beforeRound);delete g.beforeRound}
  g.shape=shape;g.dome=shape==='cabochon'||shape===source.shape&&!!source.dome;
  if(g.edge)g.traceCut=shape===source.shape&&source.traceCut!==false;
  if(!['prism','crystal'].includes(shape))delete g.ridge;
  select(false)
 };
 $('cpShapes').onclick=()=>tab(false);$('cpFine').onclick=()=>tab(true);
 if($('cpSeat')){$('cpSeat').value=index;$('cpSeat').onchange=e=>{index=+e.target.value;select(!grid.hidden);spin.change(model(),pose())}}
 $('cpReset').onclick=()=>{gems[index]={...c.gems[index]};if(!index)draft.turn=c.turn;select(!grid.hidden)};
 $('cpApply').onclick=()=>{
  if(!window.collectionModel({c:draft,variant:head})){toast('Check the measurements before saving.');return}
  if(JSON.stringify(gems)!==JSON.stringify(c.gems)){
   c=draft;delete c.mounting;rack=null;redraw()
  }
  close()
 };
 select(true)
}
function gemEditor(i,g,ratio){
 if(i>6||i>c.gems.length)return;
 const side=seatName(c,i),others=c.gems.slice(1).filter((g,j)=>window.gemSide(g,j+1)!==side);
 // Mirror an unmatched stone, then start a smaller outer pair.
 const mate=i&&others[i-1-others.length];
 const size=i>2?1.8:3;
 g=g||c.gems[i]||mate||{name:'Diamond',shape:'round',color:'#e8eef4',width:size,length:size};
 editing={...g};let max=i?8:18;
 if(i){
  editing.side=side;
  if(!c.gems[i]){
   delete editing.shift;delete editing.offset;delete editing.photoSeat;delete editing.seatAngle;delete editing.seatWidth;
   if(g===mate){delete editing.fromPhoto;delete editing.picked}
  }
 }
 const direction=editing.angle??(i?g.turn:c.turn)??0;
 let previousWidth=g.beforeRound?.width??g.width,previousLength=g.beforeRound?.length,wasRound=g.shape==='round';
 show(title((c.gems[i]?'Edit ':'Add ')+(i?seatLabel(c,i)+' accent':'centre stone'))+
 '<div id="stoneHead" class="row"><canvas id="gemSample"></canvas><div>'+(client?'<p class="sub">Pick a colour below to preview your stone.':action('gemPhoto','Upload stone photo','upload','secondary')+'<p class="sub">'+(g.tile?'Using your photo. A colour below replaces it.':'Use a clear, face-up photo of one stone.'))+'</p></div></div>'+
 '<div class="stonePalette">'+stones.map(([n,col],j)=>'<button class="stoneColor" style="--col:'+col+'" aria-label="'+n+'" title="'+n+'" data-do="preset" data-v="'+j+'"></button>').join('')+'<input type="color" id="custom" aria-label="Custom stone colour" value="'+g.color+'"></div>'+
 '<div class="pair"><label class="field">Stone name<input id="gemName" autocomplete="off" '+(client?'readonly ':'')+'maxlength="52" value="'+esc(g.name)+'"></label><label class="field">Cut<select id="shape">'+selectOptions(Object.fromEntries(shapes.map(x=>[x,cutLabel(x)])),g.shape)+'</select></label></div>'+
 '<div class="triple">'+['length','width','depth'].map(k=>'<label class="field">'+cap(k)+' (mm)<input type="text" autocomplete="off" spellcheck="false" inputmode="decimal" min="'+(k==='depth'?'.1':1)+'" max="'+(k==='depth'?16:max)+'" step=".01" id="g'+k+'" value="'+(g[k]||'')+'" placeholder="Optional"></label>').join('')+'</div>'+
 (ratio&&Number.isFinite(ratio)?'<button type="button" id="useRatio" class="link ratio">Estimate width from photo · '+ratio.toFixed(2)+' ∶ 1</button>':'')+
 '<div class="gemCutOptions"><label class="tick"><input id="domeCut" type="checkbox" '+(g.dome?'checked':'')+'>Smooth dome</label>'+(g.edge?'<label class="tick"><input id="traceCut" type="checkbox" '+(g.traceCut!==false?'checked':'')+'>Use outline</label>':'')+'</div>'+
 (i?'<div class="pair"><label class="field">Side<select id="gemSideSelect">'+selectOptions(Object.fromEntries(['left','right'].filter(s=>c.gems.filter((g,j)=>j&&j!==i&&window.gemSide(g,j)===s).length<3).map(s=>[s,cap(s)])),editing.side)+'</select></label><label class="field">Setting<select id="gemMount">'+selectOptions({'':'Auto · '+RS.accent({},currentHead(),c),...RS.mounts},editing.mount||'')+'</select></label></div>':'')+
 '<label class="field">Setting size (%)<input type="number" inputmode="numeric" id="gemScale" min="60" max="180" step="1" value="'+Math.round((g.mountScale||1)*100)+'"></label>'+
 '<label class="field">Direction in 3D<select id="gemTurn">'+selectOptions({0:'Upright',90:'East–west',...(![0,90].includes(direction)?{[direction]:direction+'° · custom'}:{})},String(direction))+'</select></label>'+
 (client?'':'<label class="field">Stone assessment<select id="stoneRisk">'+selectOptions({unknown:'Treatment unconfirmed',reviewed:'Faceted · treatment reviewed',fragile:'Fragile or fracture-filled · setter review',special:'Cabochon, pearl or other specialist seat'},editing.risk||'unknown')+'</select></label>')+
 '<p class="sub">Measure with calipers. Stone type and treatment need a jeweller’s check.</p><div class="foot">'+(i&&c.gems[i]?action('removeGem','Remove','trash','danger'):'')+action('gemApply','Apply stone','check')+'</div>');
 editing.i=i;stoneTile($('gemSample'),editing);
 function previewGem(){
  const next=$('shape').value;
  if(next!==editing.shape){
   if(['prism','crystal','rough','cabochon'].includes(next)||editing.shape==='cabochon')$('domeCut').checked=next==='cabochon';
   if(!['prism','crystal'].includes(next))delete editing.ridge
  }
  $('domeCut').disabled=['prism','crystal','rough','cabochon'].includes(next);
  if($('domeCut').disabled)$('domeCut').checked=next==='cabochon';
  editing.shape=next;editing.dome=$('domeCut').checked;
  if($('traceCut')){if(editing.shape!==g.shape)$('traceCut').checked=false;editing.traceCut=$('traceCut').checked}
  const round=editing.shape==='round';
  if(round&&!wasRound){
   previousWidth=$('gwidth').value;previousLength=$('glength').value;
   if(Number(previousWidth)>=1&&Number(previousWidth)<=Number(previousLength)&&Number(previousLength)<=max)
    editing.beforeRound={width:Number(previousWidth),length:Number(previousLength)}
  }
  if(!round&&wasRound){
   if(previousLength!=null)$('glength').value=previousLength;
   $('gwidth').value=previousWidth;delete editing.beforeRound;RingDecimal.read($('glength'))
  }
  if(round)$('gwidth').value=$('glength').value;
  wasRound=round;RingDecimal.read($('gwidth'));
  $('gwidth').disabled=editing.shape==='round';
  if(!$('glength').value||!$('glength').validity.valid||!$('gwidth').value||!$('gwidth').validity.valid)return;
  editing.length=clamp(+$('glength').value,1,max);editing.width=clamp(+$('gwidth').value,1,max);
  stoneTile($('gemSample'),editing)
 }
 previewGem();for(let k of ['shape','glength','gwidth','domeCut','traceCut','gemTurn'])if($(k))$(k).oninput=previewGem;
 if($('useRatio'))$('useRatio').onclick=()=>{
  if($('shape').value==='round'){toast('Round stones use equal length and width.');return}
  const w=Number($('glength').value)/ratio;if(!(w>=1&&w<=max)){toast('Enter a valid measured length first.');return}
  $('gwidth').value=w.toFixed(2);previewGem();toast('Photo estimate only. Confirm width with calipers.')
 };
 $('custom').oninput=()=>colour($('custom').value,'Custom stone')
}
function colour(col,name){
 modal.querySelectorAll('.stoneColor').forEach(b=>b.setAttribute('aria-pressed',b.title===name));
 delete editing.fromPhoto;delete editing.picked;delete editing.tile;delete editing.texture;delete editing.textureId;
 if(['Moonstone','Opal','Cat’s eye','Pearl'].includes(name))editing.dome=$('domeCut').checked=true;
 else if(name!=='Custom stone')editing.dome=$('domeCut').checked=false;
 if($('domeCut').disabled)editing.dome=$('domeCut').checked=editing.shape==='cabochon';
 if(!client)$('stoneRisk').value='unknown';
 editing.name=name;editing.color=col;$('custom').value=col;$('gemName').value=name;
 document.querySelector('#stoneHead p').textContent='A sample in your selected colour. Confirm the stone at the bench.';
 stoneTile($('gemSample'),editing)
}
function applyGem(){
 let {i,...g}=editing;
 for(let el of [$('glength'),$('gwidth'),$('gdepth')]){
  RingDecimal.read(el);
  if(!el.checkValidity()||(!el.value&&el.id!=='gdepth')){toast('Enter '+el.min+'–'+el.max+' mm, with up to two decimal places.');el.focus();return}
 }
 g.length=Number($('glength').value);g.width=Number($('gwidth').value);
 if(g.width>g.length){toast('Length must be at least as large as width.');return}
 if($('gdepth').value)g.depth=+$('gdepth').value;else delete g.depth;
 const scale=Number($('gemScale').value);
 if(!Number.isInteger(scale)||scale<60||scale>180){toast('Set the metal size between 60% and 180%.');$('gemScale').focus();return}
 if(scale===100)delete g.mountScale;else g.mountScale=scale/100;
 if(!client)g.risk=$('stoneRisk').value;
 g.name=$('gemName').value.trim()||'Custom stone';
 const crop=g.picked;delete g.picked;
 const degrees=+$('gemTurn').value;
 if([0,90].includes(degrees))delete g.angle;else g.angle=degrees;
 g.turn=degrees===90?90:0;
 if(!i){
  if(!c.bare)c.shoulderSpan=window.bandFootprint(c,currentHead());
  c.turn=g.turn
 }
 else{
  if(g.side!==$('gemSideSelect').value){
   if(g.offset)g.offset*=-1;
   if(g.photoSeat)g.photoSeat=[-g.photoSeat[0],g.photoSeat[1]];
   if(g.seatAngle!=null)g.seatAngle*=-1
  }
  g.side=$('gemSideSelect').value;
  if($('gemMount').value)g.mount=$('gemMount').value;else delete g.mount
 }
 if(!client&&c.bare){c.gems.length=1;if(c.trace)c.trace.slots.length=1}
 rack=null;delete c.mounting;c.bare=false;c.gems[i]=g;R.editSlot(c,i,crop);close();redraw();
 if(c.trace&&c.trace.slots[i]?.enabled){
  if(!$('design').classList.contains('editing'))$('photoDeck').scrollIntoView({block:'nearest'});
  toast('Stone applied. Use Adjust fit to align the photo.')
 }
}

function present(){
 const items=ordered().map(i=>({...concept(i),index:i,angle:pose(i),source:$('card'+i)}));
 const centre=c.gems[0];
 const preset=!c.bare&&!centre.tile&&stones.find(([n,col])=>centre.name===n&&centre.color===col);
 const caption=[metalName(c),finishes[c.finish],preset?.[0],c.bare?'Band only':c.gems.length===1?cutLabel(c.gems[0].shape)+(c.gems[0].dome?' dome':' cut'):c.gems.length+' stones',inFlow()&&!c.bare?RS.label(c,currentHead()):''].filter(Boolean).join('  ·  ');
 StudioDisplay.present({items,caption,show,modal,download,I,fail,choose:i=>{
  applyDesign(i);close();
  if(client)showChosen();else document.querySelector('#variants .matched').scrollIntoView({block:'nearest'});
  toast(concept(i).name+' chosen.')
 }})
}
function sculptBand(index=selectedIndex(),pose=null){
 const design=concept(index);
 disposeGuide=window.SculptEditor.open({model:design.cfg,head:design.v,show,close,closeBtn,I,pose,commit:sculpt=>{
  if(index!==selectedIndex()){
   restoring=true;
   try{applyDesign(index)}finally{restoring=false}
  }
  if(sculpt)c.sculpt=sculpt;else delete c.sculpt;
  refresh()
 }})
}
function clientLesson({cfg,v:head},index,returnToPreview){
 disposeGuide=window.openClientGuide({
  c:cfg,v:head,style:styleName(cfg),metal:metalName(cfg),setting:RS.label(cfg,head),finish:finishes[cfg.finish],
  plan:cfg.metal==='silver'?metalFor(cfg,head):null,card:$('card'+index),
  material:metalFor(cfg,head),profile:profileName(cfg),stoneList:stoneLabels(cfg,head),engraving:engravingLabel(cfg),
  modal,show,closeBtn,esc,I,close,returnToPreview
 })
}
function view3d(i,fromCard=false,angle){
 const index=fromCard?i:selectedIndex();
 const design=fromCard?concept(i):{cfg:c,v:i,name:modelName(i)};
 const {cfg,v:head,name}=design;
 const plan=client?metalFor(cfg,head):window.silverPlan(cfg,head);
 const weight=plan.ok?'<div class="peekMass">Prepare ≈ '+grams(plan.total)+' of '+metalName(cfg)+(plan.needsMounting?' · Weigh any additional metal separately':'')+'</div>':'';
 const description=cfg.bare?R.describe[R.design(cfg.style)]:styleName(cfg)+' · '+RS.note(cfg,head);
 const specs=metalName(cfg)+' · '+finishes[cfg.finish]+' · '+profileName(cfg)+' · '+BandEditor.summary(cfg)+' · Ø '+num(cfg.diameter,3)+' mm';
 const different=fromCard&&selectedIndex()!==i;
 show(title(name)+'<p class="sub">'+description+'</p><div class="visual big"><canvas id="large" tabindex="0" aria-label="Rotate ring by dragging or using the arrow keys"></canvas><span>'+I('rotate')+'Drag to rotate</span></div><div class="line orbit">'+action('zoomOut','','minus','iconbtn')+'<button data-do="centre" class="link">'+I('reset')+'Reset view</button>'+action('zoomIn','','plus','iconbtn')+(!cfg.bare?'<button id="parts" class="link" aria-pressed="false">Show parts</button>':'')+'</div>'+'<button id="sculptLook" class="secondary">'+I('sculpt')+' Sculpt in 3D</button>'+'<p class="sub">'+specs+'</p>'+weight+'<div class="foot">'+action('png','Save image','download','secondary')+(different?'<button class="secondary" id="pickDesign">Choose design</button>':'')+(client?'<button id="guideLook" class="primary">Making guide '+I('arrow')+'</button>':action('startGuide','Making guide','arrow'))+'</div>','inspector');
 const orbit=StudioDisplay.rotate($('large'),design,angle||pose(index),a=>{
  if($('parts')){$('parts').setAttribute('aria-pressed',String(!!a.explode));$('parts').textContent=a.explode?'Assemble':'Show parts'}
 });
 if($('parts'))$('parts').onclick=()=>orbit.explode();
 if($('sculptLook'))$('sculptLook').onclick=()=>sculptBand(index,orbit.angle);
 for(const [k,txt,fn] of [['zoomOut','Zoom out',()=>orbit.zoom(-.2)],['zoomIn','Zoom in',()=>orbit.zoom(.2)],['centre','Reset view',orbit.reset]]){
   const b=modal.querySelector('[data-do="'+k+'"]');b.setAttribute('aria-label',txt);b.onclick=fn
 }
 if(different)$('pickDesign').onclick=()=>{applyDesign(index);close();if(client)showChosen();toast(name+' chosen.')};
 modal.querySelector('[data-do="png"]').onclick=e=>exportImage(false,orbit.angle,design,e.currentTarget).catch(fail);
 if(!client)modal.querySelector('[data-do="startGuide"]').dataset.v=index;
 else $('guideLook').onclick=()=>clientLesson(design,index,()=>view3d(i,fromCard,orbit.angle));
}
async function exportImage(sheet,a,item={cfg:c,v:currentHead(),name:concept(selectedIndex()).name},button){
 // A saved comparison must represent a single moment. Capture all four
 // alternatives, their materials and captions before yielding to a worker.
 const items=(sheet?ordered().map(k=>({...concept(k),pose:pose(k)})):[{...item,pose:{...a,zoom:1}}])
  .map(d=>({...d,cfg:{...d.cfg,gems:d.cfg.gems.map(g=>({...g}))}}));
 const chosen=sheet?c:items[0].cfg,engraving=engravingLabel(chosen);
 const differentProfiles=sheet&&items.some(d=>profileName(d.cfg)!==profileName(chosen));
 const desc=[metalName(chosen),finishes[chosen.finish],differentProfiles?'':profileName(chosen)+' profile',BandEditor.summary(chosen),'Ø '+num(chosen.diameter,3)+' mm inside'].filter(Boolean).join(' · ');
 const tag=d=>[styleName(d.cfg),d.cfg.bare?'Band only':RS.label(d.cfg,d.v),differentProfiles?profileName(d.cfg):''].filter(Boolean).join(' · ');
 const caption=sheet?'Ring design variations':tag(items[0]);
 const lines=stoneLabels(chosen,sheet?currentHead():items[0].v);
 if(engraving)lines.push('Engraving · '+engraving);
 if(chosen.inlay)lines.push('Inlay · '+metals[chosen.inlay.metal]+' · '+chosen.inlay.pattern+' · Visual preview');
 const w=sheet?1700:1280,h=(sheet?1448:1022)+lines.length*36,t=canvas(w,h),p=t.getContext('2d');
 p.fillStyle='#fcfaf6';p.fillRect(0,0,w,h);p.fillStyle='#553823';p.font='bold 25px Arial';p.fillText('THE RING EXPERIENCE    /    NEGOMBO',60,65);
 p.font='52px Georgia';p.fillText(caption,60,133,w-120);
 p.font='26px Arial';p.fillText(desc,60,185,w-120);
 const previous=button?.innerHTML;
 if(button){button.disabled=true;button.textContent='Preparing…'}
 try{
  for(const [i,design] of items.entries()){
   const b=canvas(sheet?740:1050,sheet?440:648);
   const weight=client?metalFor(design.cfg,design.v):design.cfg.metal==='silver'?silverFor(design.cfg,design.v):null;
   await StudioDisplay.exportView(b,design,design.pose);
   const x=sheet?55+i%2*842:115,y=sheet?220+Math.floor(i/2)*561:222;
   p.drawImage(b,x,y);p.fillStyle='#443124';p.font='32px Georgia';
   if(sheet)p.fillText(pad(i+1)+'    '+tag(design),x+32,y+480,700);
   if(weight?.ok){
    p.font='23px Arial';p.fillText('Prepare ≈ '+grams(weight.total)+(design.cfg.metal==='silver'?' 925':' '+design.cfg.karat+'K')+(weight.needsMounting?' · band only':''),x+(sheet?32:235),y+(sheet?515:694))
   }
  }
  p.fillStyle='#664f3b';p.font='23px Arial';
  lines.forEach((s,i)=>p.fillText(s,64,h-74-(lines.length-1-i)*36,w-128));
  p.font='20px Arial';p.fillText('Concept rendering  ·  Size and setting subject to bench verification',64,h-28);
  const blob=await new Promise(resolve=>t.toBlob(resolve,'image/png'));
  if(!blob)throw Error('Image unavailable. Please try again.');
  download(blob,'Ring-Studio-'+(sheet?'comparison':pad(items[0].v+1))+'.png')
 }finally{if(button){button.disabled=false;button.innerHTML=previous}}
}
let draftProgress={};
let disposeGuide=()=>{},benchState={},benchKey='',benchScroll=0;
let lessonProgress={},expertMode=false;

function fail(err){toast(err.message||'Could not open that item.')}
function mobilePanel(on){
 $('design').classList.toggle('editing',on);placeStage();if(client)layoutDock();if(phone.matches)window.scrollTo(0,0)
}
function starters(){
 show(title(client?'Start over?':'Start a ring')+'<p class="sub">'+(client?'Choose a new ring to clear this design and undo history.':'Pick a starting point, then enter the measurements.')+'</p><div class="starterGrid">'+
   ['Reference photo','Plain band','Natural flow','Gemstone'].map((name,index)=>client&&!index?'':'<button data-starter="'+index+'">'+(index?'<canvas width="370" height="220"></canvas>':I('image'))+name+'</button>').join('')+
   '</div>'+(client?'<div class="foot">'+action('close','Keep current ring','','secondary')+'</div>':'<small>This replaces the working ring. Saved designs stay on this device.</small>'));
 modal.querySelectorAll('[data-starter]').forEach(btn=>{
  const j=+btn.dataset.starter;
  if(!j){
   btn.onclick=()=>choosePhoto('fresh');return
  }
  const sample=newRing();
  if(j<3)sample.bare=true;
  if(j===2)sample.style='flow';
  const t=btn.querySelector('canvas');
  requestAnimationFrame(()=>{if(t.isConnected)drawRing(t,sample,0,{...(j===2?{az:.14,elev:.39,roll:-.1}:viewData[0]),quick:true})});
  btn.onclick=()=>reset(sample)
 })
}
function clearJob(){
 
 clearTrail();lastBand='classic';draftProgress={};collectionMode='settings';sizeUnit='diameter';
 activeHead=null;lessonProgress={};benchKey='';benchState={};projectLabel=notes='';view=0;
 $('weightDetails').hidden=true;$('moreSilver').setAttribute('aria-expanded','false');$('moreSilver').innerHTML='Breakdown '+I('plus')
}
function reset(sample=newRing()){
 if(client){stageKey=null;newConsultRing();v=0;planCache.clear();window.clearFaces()}
 clearJob();c=sample;if(organicStyles.includes(c.style))collectionMode='natural';
 home();mobilePanel(false);redraw();close();window.scrollTo(0,0)
}

async function run(b){
 if(b.querySelector('canvas[data-ready=error]')){refresh();return}
 let {do:k,v:val,k:key,j}=b.dataset,i=Number(val);
 if(!modal.open&&mode==='home'&&['present','measureHelp','sculptBand','shapeBand','selectDesign','styles','ref','refEdit','refPick','metal','finish','profile','turn','editGem','addGem','uploadGem','toggle','photoMetal','swap','sheet'].includes(k)&&invalidPlan())return;
 if(client&&!['undo','redo','selectDesign','present','sculptBand','shapeBand','measureHelp','collection','close','new','reset','clear','toggle','styles','bare','turn','metal','finish','profile','view','editGem','addGem','quickGem','preset','gemApply','removeGem','preview','sheet'].includes(k))return;
 
 if(j===undefined&&['preview','bookmark','guide'].includes(k)){
   if(invalidPlan())return;
   if(k==='preview'){view3d(i,true);return}
   i=applyDesign(i)
 }
 switch(k){
  case 'undo':stepBack(-1);break;
  case 'redo':stepBack(1);break;
  case 'selectDesign':
   applyDesign(i);
   if(client)showChosen();
   break;
  case 'basicGuide':guide(v,true,false);break;
  case 'present':present();break;
  case 'sculptBand':sculptBand(selectedIndex(),client?stage.angle:null);break;
  case 'shapeBand':{
   disposeGuide=BandEditor.open({model:c,head:currentHead(),show,title,close,I,estimate:client?metalFor:silverFor,commit:zones=>{
    if(zones)c.zones=zones;else delete c.zones;
    refresh()
   }});
   break
  }
  case 'measureHelp':show(title('How to measure')+'<div class="measureSketch">'+StudioDisplay.measure(c)+'</div><p class="sub">Use a ring sizer close to the chosen band width. Measure straight across the opening, from inside edge to inside edge.</p><p class="sub">Width runs along the finger. Thickness runs from the inside to the outside. For a shaped band, enter both at the base.</p><p class="sub">Illustration only. Use calipers for the actual measurements.</p>');break;
  case 'collection':if(!invalidPlan())chooseCollection(key);break;
  case 'photoGo':$('photoDeck').scrollIntoView({behavior:'smooth',block:'start'});break;
  case 'close':close();break;
  case 'home':home();break;
  case 'saved':await collection();break;
  case 'help':help();break;
  case 'new':starters();break;
  case 'reset':if(client){starters();break}show(title('Reset ring details?')+'<p class="sub">This replaces your working ring with the sample. Bookmarked designs stay saved.</p><div class="foot">'+action('close','Cancel','','secondary')+action('clear','Reset','reset')+'</div>');break;
  case 'clear':reset();break;
  case 'toggle':mobilePanel(!$('design').classList.contains('editing'));break;
  case 'ref':choosePhoto('ring');break;
  case 'refEdit':reviewPhoto(await photoURL(c.ref),'ring');break;
  case 'refPick':chooseReferenceGem();break;
  case 'refStone':reviewPhoto(await photoURL(c.ref),'detail',i);break;
  case 'styles':stylePicker();break;
  case 'bare':if(!invalidPlan()){rack=null;c.bare=!c.bare;redraw()}break;
  case 'turn':if(window.gemAngle(c,0)!==i){c.turn=c.gems[0].turn=i;delete c.gems[0].angle;delete c.mounting;$('mounting').value='';bandControls();photoDeck();refresh()}break;
  case 'original':await photoFit(true);break;
  case 'fine':await photoFit();break;
  case 'swap':gemEditor(0);break;
  case 'photoSheet':await savePhotoSheet();break;
  case 'savePhoto':await savePhoto(c);break;
  case 'removeRef':activeHead=activeHead??c.match??0;delete c.ref;delete c.match;delete c.trace;redraw();toast('Photo removed. Your current settings are kept.');break;
  case 'photoMetal':c.metal=key;header();photoDeck();refresh();break;
  case 'metal':case 'finish':case 'profile':
   if(c[k]===key)break;
   c[k]=key;
   if(k==='metal'){header();photoDeck()}
   else for(const btn of b.parentElement.querySelectorAll('[data-k]'))btn.setAttribute('aria-pressed',String(btn===b));
   refresh();break;
  case 'view':if(client&&view===i)stage.reset();else if(view!==i){
    view=i;$('views').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===view)));
    clearTimeout(timer);markCards();if(client)updateStage();
    queueCards(++canvasRun)
   }break;
  case 'quickGem':if(!invalidPlan())gemEditor(0);break;
  case 'editGem':gemEditor(i);break;
  case 'addGem':gemEditor(c.bare?0:c.gems.length);break;
  case 'uploadGem':pickGem();break;
  case 'target':choosePhoto('gem',i);break;
  case 'gemPhoto':choosePhoto('gem',editing.i);break;
  case 'applyPhoto':applyPhoto();break;
  case 'preset':colour(stones[i][1],stones[i][0]);break;
  case 'gemApply':editing.custom=true;applyGem();break;
  case 'removeGem':
   delete c.mounting;
   // Record identity before removing the neighbour. Index 1 can also be a
   // lone right accent, which must remain on the right in every view.
   c.gems=c.gems.map((g,index)=>index?{...g,side:window.gemSide(g,index)}:g);
   c.gems.splice(editing.i,1);c.trace?.slots.splice(editing.i,1);close();redraw();break;
  case 'reanalyse':review.analyse();break;
  case 'replacePhoto':choosePhoto(review.fresh?'fresh':review.kind,review.i);break;
  case 'preview':view3d(i);break;
  case 'largeGuide':view3d(v);break;
  case 'guide':guide(i);break;
  case 'startGuide':guide(Number.isInteger(i)?applyDesign(i):v);break;
  case 'editDesign':close();home();mobilePanel(true);break;
  case 'sheet':await exportImage(true,null,undefined,b);break;
  case 'imageGuide':exportImage(false,pose(v));break;
  case 'print':window.print();break;


 }
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button[data-do]');if(!b||b.disabled)return;
 if(!['bookmarkGuide','fileSave','localSave'].includes(b.dataset.do))delete modal.dataset.returnGuide;
 run(b).catch(fail)
});

if(scope!=='local'){
 const brand=document.querySelector('.brand'),back=document.createElement('a');
 back.href='/studio/';back.className='brand';back.setAttribute('aria-label','Back to studio');
 back.append(...brand.childNodes);back.querySelector('small').textContent='THE RING EXPERIENCE';
 
 if(client)back.insertAdjacentHTML('afterbegin',I('back'));
 brand.replaceWith(back)
}
/* consult */
/* studio-extension */
if(client){
 $('clientGuide').onclick=()=>{if(!invalidPlan())clientLesson(concept(selectedIndex()),selectedIndex())};
 startPainter();
 const target=$('design'),startOver=document.querySelector('.bar [data-do=new]');
 startOver.disabled=true;target.inert=true;target.setAttribute('aria-busy','true');
 startConsultation().catch(err=>{
  show(title('Design unavailable')+'<p class="sub">'+esc(err.message||'This design could not be opened.')+'</p><div class="foot"><a href="/studio/#collection">Collection</a>'+action('close','Start a ring','pen')+'</div>')
 }).finally(()=>{startOver.disabled=false;target.inert=false;target.removeAttribute('aria-busy');redraw();finishOpening()});
}else{
 
}

})();
