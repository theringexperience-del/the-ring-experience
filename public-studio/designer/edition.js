// The guest views share a draft and a live renderer. Workshop records and
// production controls belong to the separately authenticated document.
let edPage=0,edSignature='';
// One decision at a time. The professional tools stay available from More.
const edOrder=[0,5,1,2,3,4];
const edSteps=['style','size','stone','finish','review','metal'];
const edButton=(key,icon,name,cls='')=>'<button type="button" class="'+cls+'" data-ed="'+key+'">'+(icon?I(icon):'')+'<span>'+esc(name||tr(key))+'</span></button>';
const edGroup=items=>'<div class="edGroup">'+items.map(args=>edButton(...args)).join('')+'</div>';
function edOptions(values,field,art=()=>'',label=tr){
 return '<div class="edOptions">'+values.map(k=>'<button data-option="'+field+'" data-value="'+esc(k)+'" aria-pressed="'+(c[field]===k)+'">'+art(k)+'<span>'+esc(label(k))+'</span></button>').join('')+'</div>'
}
const edRow=(action,icon,name,detail)=>'<button class="edRow" data-ed="'+action+'">'+I(icon)+'<span><small>'+esc(name)+'</small>'+esc(detail)+'</span>'+I('arrow')+'</button>';
const massRow=()=>'<button type="button" id="edMass" data-ed="mass" aria-live="polite" aria-atomic="true" hidden>'+
 '<span><small id="edStartLabel"></small><b id="edStart"></b></span><span><small id="edEndLabel"></small><b id="edEnd"></b></span><span id="edSettingBox"><small id="edSetLabel"></small><b id="edSetMass"></b></span>'+
 I('info')+'<small id="edAllowance"></small></button>';
function edContent(){
 const h='<h2>'+tr(['shapeTitle','fitTitle','stoneTitle','finishTitle','reviewTitle','pickMetal'][edPage])+'</h2>';
 if(edPage===0){
  const shapes=['classic','flow','wave'];
  if(!shapes.includes(c.style))shapes[2]=c.style;
  const shapeLabel=k=>k===c.style&&c.nestCurve&&!c.nestGap?'Custom curve':clientWords.en[k]?tr(k):R.styles[k];
  return h+'<div class="edStyles">'+edOptions(shapes,'style',sixArt,shapeLabel)+'</div>'+
   '<div class="edSub">'+edButton('photo','image',tr('usePhoto'),'edLink')+edButton('draw','pen','Draw your ring','edLink')+'</div>'+
   '<div class="edSub sevenMore">'+edButton('natural','gem',tr('natural'),'edLink')+edButton('more','',tr('more')+' (14)','edLink')+edButton('evolve','','Explore styles','edLink')+'</div>'
 }
 if(edPage===5)return h+edOptions(['silver','yellow','rose','white','red'],'metal',k=>'<i class="swatch '+k+'"></i>')+
  (c.metal==='silver'?'':'<label class="edPurity">Gold <select id="edK">'+[9,10,14,18,22].map(k=>'<option value="'+k+'" '+(k===c.karat?'selected':'')+'>'+k+'K</option>').join('')+'</select></label>')+
  edButton('compare','side','','edLink');
 if(edPage===1)return h+'<p>'+tr('chooseSize')+'</p><div class="edMeasures">'+['diameter','width','thickness'].map(k=>{
  const [a,b]=ranges[k];
  return '<label>'+tr(k)+'<small>'+a+'–'+b+' mm</small><input type="text" inputmode="decimal" autocomplete="off" id="ed-'+k+'" data-measure="'+k+'" min="'+a+'" max="'+b+'" step="'+(k==='diameter'?'.001':'.01')+'" value="'+c[k]+'" required></label>'
 }).join('')+'</div><input id="sixWidth" type="range" data-measure-slider="width" aria-label="'+esc(tr('width'))+'" min="1.2" max="30" step="0.01" value="'+c.width+'"><p id="edError" role="alert"></p><div class="edFitLine"><p id="edFit"></p>'+
 edButton('check','check','','edLink')+'</div>'+massRow();
 if(edPage===2){
  if(c.bare&&rates&&!expiredRates()&&designPackage(rates.packages,currentSlot().pkg,c)?.id==='essential'){
   const upgrade=rates.packages.find(p=>p.id==='signature');
   return '<h2>'+esc(tr('plain'))+'</h2><p>'+esc(tr('bandOnly'))+'</p>'+
    (upgrade?edRow('signature','gem',tr('chooseGemPackage'),upgrade.name+' · '+tr('from')+' '+cash(upgrade.price)):'')
  }
  const options=stones.map(([name],i)=>'<option value="'+i+'" '+(!c.bare&&c.gems[0].name===name?'selected':'')+'>'+esc(name)+'</option>').join('');
  const list='<label class="edCentre">'+(c.bare?I('gem'):'<canvas width="84" height="84" id="edJewel"></canvas>')+'<select id="edStone" aria-label="'+esc(tr('stone'))+'"><option value="">'+tr('plain')+'</option>'+
  (!c.bare&&!stones.some(([n])=>n===c.gems[0].name)?'<option selected value="original">'+esc(c.gems[0].name)+'</option>':'')+options+'</select></label>';
  if(c.bare)return h+list+'<p>'+tr('stoneHint')+'</p>'+edButton('inventory','gem','','edLink');
  const n=c.gems.length-1;
  return h+list+'<div class="edStoneRows">'+
   edRow('settings','gem',studioLocale==='en'?RS.items.length+' settings':tr('settings')+' · '+RS.items.length,RS.label(c,currentHead()))+
   edRow('cuts','gem','Cut',window.cutName(c.gems[0].shape))+
   edRow('resize','sliders',tr('resize'),dims(c.gems[0]))+
   edRow('accents',n?'edit':'plus',tr('sideStones'),n?tr('editSides')+' ('+n+')':tr('addSides'))+
   edRow('arrange','sliders','Place stones','Add, drag or remove')+
   edRow('stoneTools','edit',tr('details'),'Fine adjustments')+'</div>'+edWarnings()
 }
 if(edPage===3)return h+edOptions(Object.keys(finishes),'finish',k=>'<i class="finishSwatch '+k+'"></i>')+
  edRow('engrave','pen',tr('engrave'),c.engraving?.text||tr('personalise'));
 return h+'<div class="edSummary"><strong>'+esc(c.nestCurve&&!c.nestGap?'Custom curve':styleName(c))+' · '+esc(metalName(c))+'</strong><p>Ø '+c.diameter+' mm · '+c.width+' × '+c.thickness+' mm<br>'+esc(c.bare?tr('plain'):c.gems[0].name)+(c.bare?'':' · '+RS.label(c,currentHead())+(c.gems.length>1?' · +'+(c.gems.length-1):''))+' · '+tr(c.finish)+'</p></div>'+
 massRow()+edWarnings()+edGroup([['quote','info'],['check','check'],['certificate','download'],['portrait','image','HD image'],['show','expand','Showroom'],['replay','present',sixLabel(1)]])+'<p>'+tr('confirmFit')+'</p>'
}
function edWarnings(){
 const issue=!c.bare&&window.seatConcerns?.(c,currentHead())[0];
 return issue?'<p class="edWarn" role="status">'+esc(issue)+'</p>':''
}
function edShowStep(i){
 const n=edOrder.indexOf(i);
 if(n<0)return;
 edPage=i;edSignature='';
 $('edWizard').dataset.page=i;
 const tabs=$('edTabs');
 tabs.innerHTML='<div class="edProgress" aria-hidden="true">'+edOrder.map((_,j)=>'<i class="'+(j<=n?'edPast':'')+'"></i>').join('')+'</div>'+
 '<div class="edStepLine"><label><span>'+tr('step')+' '+(n+1)+' / '+edOrder.length+' · '+tr(edSteps[i])+'</span><select id="edJump" aria-label="'+esc(tr('goStep'))+'">'+edOrder.map((k,j)=>'<option value="'+k+'" '+(i===k?'selected':'')+'>'+(j+1)+' · '+esc(tr(edSteps[k]))+'</option>').join('')+'</select></label><button id="edPairStep" data-ed="pair" hidden></button></div>';
 $('edJump').onchange=e=>{
  if(invalidPlan()){e.target.value=i;return}
  edShowStep(+e.target.value)
 };
 $('edFoot').innerHTML=(n?edButton('back','back','','secondary'):'')+
  (i===4?(deskRole?edButton('share','upload','','primary'):edButton('appointment','',appointmentLabel,'primary')):edButton('next','arrow',tr('next')+' · '+tr(edSteps[edOrder[n+1]]),'primary'));
 $('vTry').innerHTML=I('present')+tr('try');
 $('vShortGuide').innerHTML=I('help')+tr('guide');
 $('edMenu').innerHTML=I('sliders')+'<span>'+tr('menu')+'</span>';
 $('edMenu').setAttribute('aria-label',tr('menu'));
 $('edLink').textContent=tr('share');
 $('workOpen').innerHTML=I('expand')+tr('show');
 document.querySelector('.workTools span').innerHTML=I('rotate')+tr('drag');
 editionChanged();
 $('edContent').scrollTop=0;
 if(matchMedia('(max-width:900px) and (max-height:500px)').matches&&scrollY>15){
  $('edWizard').scrollIntoView({block:'start',behavior:'instant'})
 }else if(scrollY>15)window.scrollTo({top:0,behavior:'instant'})
}
// Keep this tab's ring and temporary photo intact. Never invoke a guest
// handoff from a signed-in editor or copy the draft into another tab.
function edJewellery(){
 const home=deskRole?studioExtras?.home:'/studio/';
 if(!home)return '';
 const links=['bangle','earrings','nose','pendant'].map(key=>
  '<a class="secondary" href="'+esc(home)+'#'+key+'" target="_blank" rel="noopener noreferrer">'+esc(tr(key))+'</a>');
 return '<details class="edJewellery"><summary>'+esc(tr('otherJewellery'))+'</summary><p>'+esc(tr('pieceTab'))+'</p><div class="edGroup">'+links.join('')+'</div></details>'
}
function edMenu(){
 const group=(name,list,open=false)=>'<details '+(open?'open':'')+'><summary>'+esc(name)+'</summary>'+edGroup(list)+'</details>';
 const links=[['quote','info','Packages'],['portrait','image','HD image'],['share','upload'],['version','bookmark'],['versions','bookmark'],['reset','reset']];
 show(title(tr('menu'))+'<div class="edMenuBody">'+
  '<div class="edLangRow"><a class="edCollection" href="/studio/?mode=client#collection">'+tr('collection')+'</a><select id="edLang" aria-label="Language">'+Object.entries(studioLanguages).map(([key,name])=>'<option value="'+key+'">'+name+'</option>').join('')+'</select></div>'+
  edJewellery()+group(tr('myRing'),links,true)+
  group(tr('designTools'),[['draw','pen','Draw your ring'],['photo','image',tr('usePhoto')],...sevenActions,['ideas','help'],['switch','sliders',tr('designer')],['more','cube'],['shuffle','reset',sixLabel(2)],['carve','sculpt',sixLabel(3)],['show','expand'],['face','top',sixLabel(view===1?5:4)],['resetView','reset',tr('viewReset')],['pair','round'],['duet','round',sixLabel(0)],['inventory','gem']])+
  group(tr('workshop'),[['budget','sliders'],['check','check'],['guide','help'],['certificate','download'],['replay','present',sixLabel(1)],['compare','side']])+
  edButton('end','close','','edLink')+'</div>','vDialog');
 $('edLang').value=studioLocale;
 $('edLang').onchange=e=>{
  studioLocale=e.target.value;
  try{sessionStorage.setItem('studio.language',studioLocale)}catch{}
  document.documentElement.lang=studioLocale;
  close();edShowStep(edPage)
 }
}
function edStoneTools(){
 show(title(tr('stoneTools'))+sixTray()+
  '<div id="edSeats">'+c.gems.map((g,i)=>'<button class="edRow" data-seat="'+i+'">'+I('edit')+'<span><small>'+esc(RS.position(c,i)+' · '+(i?RS.accent(g,currentHead(),c):RS.label(c,currentHead())))+'</small>'+esc(g.name)+' · '+esc(dims(g))+'</span>'+I('arrow')+'</button>').join('')+'</div>'+
  edGroup([['arrange','sliders'],['inventory','gem']]),'vDialog');
 for(const btn of $('edSeats').children)btn.onclick=()=>gemEditor(+btn.dataset.seat);
 for(const btn of modal.querySelectorAll('[data-jewel]')){
  stoneTile(btn.firstElementChild,edStone(stones[+btn.dataset.jewel][0],'round',4));
  btn.onclick=()=>{close();const el=$('edStone');if(el.value===btn.dataset.jewel)return;el.value=btn.dataset.jewel;el.dispatchEvent(new Event('change',{bubbles:true}))}
 }
}
function edInvalid(){
 const field=[...document.querySelectorAll('#edContent input[data-measure]')].find(f=>{RingDecimal.read(f);return !f.validity.valid});
 if($('edError'))$('edError').textContent=field?field.validationMessage:'';
 return field
}
function compareReference(){
 const {original,angle}=referenceViews.get(currentSlot())||{};
 if(!original)return;
 const design=concept(selectedIndex());
 show(title('Compare with reference')+
  '<div id="edCompared"><figure><figcaption>Photo cutout</figcaption></figure><figure><figcaption>Editable 3D ring</figcaption><canvas id="edCompareModel" aria-label="Drag to rotate your design"></canvas></figure></div>'+
  '<p>Drag the design to compare. Hidden surfaces and dimensions are estimates. The photo stays in this view.</p>'+
  '<div class="vRow"><button class="secondary" data-ed="photo">Replace photo</button><button class="primary" data-do="close">Keep editing</button></div>','vDialog');
 $('edCompared').firstElementChild.append(original);
 const spin=StudioDisplay.rotate($('edCompareModel'),design,{...angle,zoom:1});
 disposeGuide=()=>spin.dispose()
}
// Resolve an exact gallery code, never an external image URL. Only the selected
// tile goes to the normal, on-device photo review. Leave the draft untouched
// until the customer accepts the preview.
async function openPrintedRing(item){
 show(title(esc(item.id+' · '+item.name))+'<p id="printLoading" role="status">Opening the printed reference…</p>','vDialog');
 const progress=$('printLoading'),current=()=>progress.isConnected&&modal.open;
 try{
  const img=await photoURL(item.image);
  if(!current())return;
  const t=document.createElement('canvas');
  t.width=img.naturalWidth/5;t.height=img.naturalHeight/item.rows;
  t.getContext('2d').drawImage(img,item.col*t.width,item.row*t.height,t.width,t.height,0,0,t.width,t.height);
  const file=await new Promise(resolve=>t.toBlob(resolve,'image/png'));
  if(!file)throw Error();
  if(!current())return;
  close();
  window.RingPhoto.pick({model:c,reference:{code:item.id,file,fallback:useReferenceDesign},
   commit(...args){
    const slot=currentSlot();
    slot.pkg=item.package;slot.source=item.id;slot.goal=null;
    useReferenceDesign(...args)
   }})
 }catch{
  if(current())progress.textContent='Could not load this design. Go back to the collection and try again when connected.'
 }
}
function referenceStart(){
 const code=new URLSearchParams(location.search).get('print')?.toUpperCase();
 if(code&&!modal.open){
  const item=printRings.find(r=>r.id===code);
  history.replaceState(history.state,'',modeURL(guided));
  if(item)openPrintedRing(item);
  else show(title('Design not found')+'<p>Choose a printed ring from the collection.</p>','vDialog');
  return true
 }
 if(!modal.open&&new URLSearchParams(location.search).get('draw')==='1'){history.replaceState(history.state,'',modeURL(guided));edAction('draw');return true}
 if(modal.open||new URLSearchParams(location.search).get('reference')!=='1')return false;
 history.replaceState(history.state,'',modeURL(guided));
 show(title(tr('usePhoto'))+
  '<p class="edPhotoHelp">Show one whole ring on a plain background. Check the 3D match, confirm the inside diameter and add another angle if needed.</p>'+
  '<button class="primary edWide" data-ed="photo">'+I('image')+'Choose a photo</button><p class="edPhotoHelp">Your photo stays on this device. A single view can only estimate hidden details.</p>','vDialog');
 return true
}
function editionChanged(){
 if($('edOriginal')){
  const photo=!!referenceViews.get(currentSlot());
  $('edOriginal').hidden=!photo;
  $('workName').hidden=photo;
  if(c.nestCurve&&!c.nestGap&&c.bare)$('workName').textContent='Custom curve'
 }
 if(!guided||!$('edContent'))return;
 if($('sevenMove'))$('sevenMove').hidden=!!c.bare;
 const signature=JSON.stringify([edPage,edPage===2&&c.bare?[currentSlot().pkg,expiredRates()?null:rates?.packages]:null,c.style,edPage===0&&c.nestCurve?[c.nestCurve,c.widthCurve,c.outline,c.width,c.thickness]:null,c.metal,c.karat,c.finish,c.bare,currentHead(),c.setting,c.engraving,c.gems,edPage===4?[c.diameter,c.width,c.thickness]:null]);
 if(signature!==edSignature){
  edSignature=signature;
  $('edContent').innerHTML=edContent();sixSamples();
  if($('edJewel'))stoneTile($('edJewel'),c.gems[0])
 }
 for(const field of $('edContent').querySelectorAll('input[data-measure]')){
  if(document.activeElement!==field&&field.validity.valid&&RingDecimal.read(field)!==c[field.dataset.measure])field.value=c[field.dataset.measure]
 }
 sixSlide();
 const bad=edInvalid();
 const valid=!bad;
 const price=valid&&navigator.onLine?retail(currentSlot(),c,currentHead()):null;
 const plan=valid?metalFor(c,currentHead()):null;
 $('edPrice').textContent=price?((price.unknown||price.pkg.id!==currentSlot().pkg?tr('from')+' ':'')+cash(price.cost)):valid?tr('ask'):'—';
 $('edPkg').textContent=price?.pkg.name||tr('quote');
 const metal=c.metal==='silver'?'925 '+tr('silver'):c.karat+'K '+tr(c.metal);
 $('edWeight').textContent=plan?.ok?'≈ '+grams(plan.total):'—';
 $('edWeightTitle').textContent=metal+' · '+tr('prepare');
 if($('edMass')){
  $('edMass').hidden=!plan?.ok;
  if(plan?.ok){
   $('edStartLabel').textContent=tr('prepare');
   $('edStart').textContent='≈ '+grams(plan.total);
   $('edSettingBox').hidden=!plan.hasStones;
   $('edMass').classList.toggle('withSettings',plan.hasStones);
   $('edSetLabel').textContent=tr('mountMass');
   $('edSetMass').textContent='≈ '+grams(plan.mounting);
   $('edEndLabel').textContent=tr(plan.hasStones?'bandMass':massLabel(c));
   $('edEnd').textContent='≈ '+grams(plan.hasStones?plan.stock:plan.band);
   $('edAllowance').textContent=[plan.allowance+'% '+tr('stockReserve'),
    plan.hasStones?tr('noGems'):'',
    c.inlay?'Inlay excluded':'',plan.proxy?'Check alloy density':''].filter(Boolean).join(' · ')
  }
 }
 if($('edFit'))$('edFit').textContent=valid?$('sizeHelper').textContent:'';
 $('edUndo').disabled=$('undo').disabled;
 $('edRedo').disabled=$('redo').disabled;
 $('edRingLabel').textContent=slots.length===2?'Ring '+(sideIndex?'B':'A'):'';
 $('edRingLabel').hidden=slots.length!==2;
 if($('edPairStep')){
  $('edPairStep').hidden=slots.length!==2;
  $('edPairStep').textContent=$('edRingLabel').textContent+' ⇄'
 }
}
function useReferenceDesign(cfg,head,cutout,angle){
 c=cfg;v=activeHead=head;collectionMode=organicStyles.includes(c.style)?'natural':'settings';rack=null;liveField=null;stageKey=null;redraw();
 // Attach pixels to this local checkpoint only, even on a repeated import.
 if(cutout){
  const photo={original:cutout,angle};
  referenceViews.set(currentSlot(),photo);
  if(trail[position])referenceSteps.set(trail[position],photo);
  editionChanged()
 }
 if(guided)edShowStep(0);
 if(angle&&stage)stage.change({cfg:c,v:head},angle)
}
function edLab(tool){
 if(guided)return;
 disposeGuide=window.ShapeLab.open({model:c,head:currentHead(),show,title,close,tool,commit:(cfg,nextHead,photo)=>{
  if(photo)return useReferenceDesign(cfg,nextHead,photo.cutout,photo.angle);
  c=cfg;v=activeHead=nextHead;collectionMode=organicStyles.includes(c.style)?'natural':'settings';rack=null;redraw()
 }})
}
function edMore(){
 show(title('Design tools')+'<div class="edMenuBody">'+edJewellery()+'</div>'+edGroup([['draw','pen','Draw your ring'],['inlay','pen','Inlay'],...sevenActions,['portrait','image','HD image'],['ideas','help'],['compare','side'],['duet','round',sixLabel(0)],['replay','present',sixLabel(1)],['pair','round'],['inventory','gem'],['show','expand'],['certificate','download'],['check','check'],['switch','back',tr('client')]]),'vDialog')
}
function edAction(key){
 const actions={
  cuts:()=>cutPicker(0),light:sevenLight,lens:()=>sevenLens(),evolve:sevenEvolve,portrait:sevenPortrait,contour:sevenContour,
  signature:()=>{
   const upgrade=rates?.packages.find(p=>p.id==='signature');
   if(!upgrade||expiredRates())return estimateDialog();
   const s=currentSlot(),previous=designPackage(rates.packages,s.pkg,c);
   if(s.goal&&s.goal===previous?.silver)s.goal=upgrade.silver;
   s.pkg=upgrade.id;consultChanged();$('edStone')?.focus({preventScroll:true})
  },
  draw:()=>window.RingDrawing.open({model:c,head:currentHead(),commit:useReferenceDesign}),
  photo:()=>window.RingPhoto.pick({model:c,commit:useReferenceDesign}),natural:naturalCollection,resize:sizeStones,
  settings:settingPicker,shuffle:sixSurprise,duet:duetStudio,replay:creationReplay,carve:()=>sculptBand(selectedIndex(),stage.angle),face:sixView,
  ideas:designBrief,compare:compareMetals,pair:makeMatch,check:()=>designCheck().catch(fail),certificate:designCertificate,show:openShowroom,
  menu:edMenu,stoneTools:edStoneTools,accents:accentEditor,versions:showVersions,reset:starters,resetView:()=>$('homeView').click(),
  next:()=>edShowStep(edOrder[edOrder.indexOf(edPage)+1]),back:()=>edShowStep(edOrder[edOrder.indexOf(edPage)-1]),guide:()=>$('clientGuide').click(),more:stylePicker,tools:edMore,
  mass:weightPanel,quote:()=>estimateDialog(),budget:()=>c.metal==='silver'?chooseWeight():estimateDialog(),inventory:()=>openStockGems(),editStone:()=>gemEditor(0),arrange:arrangeStones,engrave:engraveRing,
  try:()=>$('vTry').click(),share:()=>$('vShare').click(),appointment:()=>workshopRequest().catch(fail),version:saveVersion,end:()=>$('vFinish').click(),
  switch:()=>{flushDraft();if(stored()[0]?.id!==draftId){toast('Use Share to keep an editable file before changing modes.');return}location.assign(modeURL(!guided)+'#resume')},
  form:()=>edLab('form'),sketch:()=>edLab('sketch'),inlay:()=>edLab('inlay')
 };
 actions[key]?.()
}
function startEdition(){
 if($('edNetwork'))return;
 const bar=document.querySelector('.bar');
 bar.insertAdjacentHTML('afterend','<div id="edNetwork" role="status"></div>');
 if(!navigator.onLine)$('edNetwork').textContent='Offline · Save an editable ring file before leaving this tab.';
 window.addEventListener('studio-rates',editionChanged);
 window.addEventListener('offline',()=>{
  rates=null;rateTime=0;planningBar();editionChanged();
  if($('vQuote')||$('vStoneList')){close();toast('Reconnect to check current prices and stones.')}
 });
 window.addEventListener('online',getRates);
 $('vInspect').onclick=()=>{if(!invalidPlan())edAction('check')};
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ed],[data-step],[data-option]');
  if(!b)return;
  if(b.dataset.ed!=='end'&&invalidPlan())return;
  try{
   if(b.hasAttribute('data-step'))return edShowStep(+b.dataset.step);
   const {option,value,ed}=b.dataset;
   if(option){
    if(option==='style'){c=shapedCopy(c,value);collectionMode=organicStyles.includes(value)?'natural':'settings';rack=null}
    else c[option]=value;
    redraw();return
   }
   if(modal.contains(b))close();
   edAction(ed)
  }catch(err){fail(err)}
 });
 sevenGestures();
 $('workName').insertAdjacentHTML('afterend','<button id="edOriginal" hidden>'+I('image')+'Compare photo</button>');
 $('edOriginal').onclick=compareReference;
 if(!guided){
  const pro=document.createElement('div');pro.id='edPro';
  $('vDock').before(pro);pro.append($('vDock'));
  pro.insertAdjacentHTML('beforeend','<div class="edTools">'+edButton('form','sculpt','Shape lab')+edButton('photo','image',tr('usePhoto'))+edButton('draw','pen','Draw your ring')+edButton('show','expand','Showroom')+edButton('tools','sliders','More')+'</div>');
  $('gemSection').insertAdjacentHTML('beforeend',edButton('resize','sliders',tr('resize'),'edLink')+edButton('inventory','gem','Stones in stock','edLink'));
  $('vPair').onclick=makeMatch;
  installMobilePanels();
  if(!referenceStart()&&new URLSearchParams(location.search).has('ideas')){
   history.replaceState(history.state,'',modeURL(guided));designBrief()
  }
  return
 }
 window.edTranslate=tr;
 document.body.classList.add('guided');
 document.querySelector('.clientCollection').href='/studio/?mode=client#collection';
 $('homeView').insertAdjacentHTML('beforebegin','<button id="sixFace" aria-label="'+esc(sixLabel(4))+'" data-ed="face" aria-pressed="false">'+I('top')+'</button>');
 const main=document.createElement('main');main.id='edClient';
 $('design').after(main);
 main.innerHTML='<section id="edHero"><div id="edTotals"><button data-ed="quote"><small id="edPkg"></small><strong id="edPrice"></strong></button><button data-ed="mass" aria-haspopup="dialog"><small id="edWeightTitle"></small><strong id="edWeight"></strong></button></div></section>'+
 '<section id="edWizard"><nav id="edTabs"></nav><div id="edContent"></div><div id="edFoot"></div></section>';
 bar.insertAdjacentHTML('beforeend','<button id="edRingLabel" data-ed="pair" hidden></button><button id="edUndo" aria-label="Undo">'+I('undo')+'</button><button id="edRedo" aria-label="Redo">'+I('redo')+'</button><button id="edLink" data-ed="share"></button><button id="edMenu" data-ed="menu"></button>');
 $('edTotals').before($('workStage'));$('design').hidden=true;
 $('workOpen').onclick=()=>edAction('show');
 function historyMove(n){
  for(const field of $('edContent').querySelectorAll('input[data-measure]')){
   field.value=c[field.dataset.measure];RingDecimal.read(field)
  }
  stepBack(n)
 }
 $('edUndo').onclick=()=>historyMove(-1);$('edRedo').onclick=()=>historyMove(1);
 document.documentElement.lang=studioLocale;
 $('edContent').oninput=e=>{
  const t=e.target,k=t.dataset.measure;
  if(!k)return;
  const n=RingDecimal.read(t);
  if(n===null||!t.validity.valid){editionChanged();return}
  c[k]=n;const hidden=$('n'+k);
  if(hidden){hidden.value=n;RingDecimal.read(hidden)}else sizeField();
  refresh(90)
 };
 $('edContent').addEventListener('focusout',()=>{liveField=null});
 $('edContent').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
 $('edContent').onchange=e=>{
  const t=e.target;
  if(t.id==='edK')c.karat=Number(t.value);
  else if(t.id==='edSetting')return changeSetting(t.value);
  else if(t.id==='edStone'){
   if(t.value==='original')return;
   if(t.value==='')c.bare=true;
   else{
    const g=c.gems[0];
    const next=edStone(stones[+t.value][0],g.shape,g.length,g.width);
    for(const k of ['angle','turn','shift','offset','beforeRound','edge','mountScale','photoSeat','seatAngle','seatWidth','rise','incline','clawTurn','ridge','depth','outline','mount'])if(g[k]!=null)next[k]=g[k];
    c.gems[0]=next;
    c.bare=false
   }
   delete c.mounting;rack=null
  }else return;
  redraw()
 };
 edShowStep(0);
 if(referenceStart())return;
 if(new URLSearchParams(location.search).has('organic')&&!modal.open)naturalCollection();
 else if(new URLSearchParams(location.search).has('settings')&&!modal.open){
  history.replaceState(history.state,'',modeURL(guided));edShowStep(2);if(!c.bare)settingPicker()
 }else if(new URLSearchParams(location.search).has('stones')&&!modal.open){
  history.replaceState(history.state,'',modeURL(guided));edShowStep(2)
 }else if(new URLSearchParams(location.search).has('ideas')){
  history.replaceState(history.state,'',modeURL(guided));designBrief()
 }
}
