// Starting stock estimates do not set the price or change the saved design.
function metalFor(cfg,head,density,measured,sample){
 return window.ringMetal(cfg,head,silverFor(cfg,head),density,measured,sample)
}
function massLabel(cfg){
 return !cfg.bare&&(['flush','channel'].includes(cfg.setting)||cfg.gems.some(g=>['flush','channel'].includes(g.mount)))?
  'Before seat cuts':cfg.inlay?'Before inlay':'Finished band'
}
function metalExclusions(cfg,p){
 return [p.hasStones?(p.weighed?'Setting weight entered.':p.mounting?'Includes estimated settings.':'Flush settings use the band metal.')+' Gems excluded.':'',
  cfg.inlay?'Inlay excluded.':'',p.proxy?'White gold density is approximate.':''].filter(Boolean).join(' ')
}
function weightPanel(){
 if(invalidPlan())return;
 const cfg=c,head=currentHead(),base=metalFor(cfg,head);
 if(!base.ok)return toast('Check the measurements.');
 const metal=metalName(cfg),silver=cfg.metal==='silver';
 const dims='Ø '+cfg.diameter+' mm · '+cfg.width+' mm wide · '+cfg.thickness+' mm thick';
 const {range,minGauge,notes}=inspectRing(),label=massLabel(cfg);
 const depth=base.hasStones&&cfg.gems.some(g=>!g.depth);
 const field=(id,name,min,max,hint)=>'<label>'+name+'<input type="text" inputmode="decimal" autocomplete="off" id="'+id+'" min="'+min+'" max="'+max+'" step=".001" placeholder="'+hint+'"></label>';
 show(title('Metal needed')+'<p><b>'+esc(metal)+'</b><br>'+dims+'</p>'+
   '<div class="vPanel" id="edMassRows" aria-live="polite"></div>'+
   '<div id="edParts"></div><p id="edMassNote"></p>'+
   '<details class="edDensity" id="edBenchCheck"><summary>Workshop check'+(notes.length?' · '+notes.length+' to review':'')+'</summary>'+
   notes.map(n=>'<p class="edWarn">'+esc(n)+'</p>').join('')+
   stat('Inside circumference',num(Math.PI*cfg.diameter,2)+' mm')+
   stat('Band width',range.text)+stat('Thinnest centre section',num(minGauge,2)+' mm')+
   (base.length?stat('Starting strip',num(base.length,1)+' mm'):'<p>Allow for offcuts on this shaped band.</p>')+
   '<p>Check inside size and thickness with calipers.'+(base.hasStones?' Dry-fit each stone.'+(depth?' Some depths are estimated. Measure them before cutting.':''):'')+'</p>'+
   '<div id="edBenchModel"></div><p>Weigh the band and settings separately without gems. For a repeat, enter an identical band in the same alloy. This scales only the band stock.</p>'+
   field('edBandGrams',(label==='Finished band'?'Finished sample band':'Sample band · '+label.toLowerCase())+' (g)',.001,5000,grams(base.band))+
   (base.hasStones?field('edSettingGrams','All settings together (g)',0,100,(base.weighed?'Recorded':'Automatic')+' · '+grams(base.mounting)):'')+
   (!silver?field('edDensity','Supplier density (g/cm³)',1,25,num(base.density,3)):'')+
   '<div id="edScaleDiff" role="status"></div><small>Clear a field to reset it. Changes apply only to this estimate.</small></details>'+
   '<p id="edMassError" role="alert"></p><p hidden id="edCopyText"></p><div class="vRow">'+
   (silver?'<button class="secondary" data-ed="budget">Set silver limit</button>':'')+
   '<button class="primary" id="edCopyMass">Copy estimate</button></div>','vDialog');
 const headField=$('edSettingGrams'),density=$('edDensity'),sample=$('edBandGrams'),copy=$('edCopyMass');
 const auto=base.weighed?{...cfg,mounting:0}:cfg;
 const delta=(name,value,model)=>stat(name+' vs model',((value-model)>0?'+':'')+num(value-model,3)+' g');
 let note='';
 function calculate(){
  $('edCopyText').hidden=true;
  const measured=headField?RingDecimal.read(headField):null;
  const supplier=density?RingDecimal.read(density):null,band=RingDecimal.read(sample);
  const p=metalFor(cfg,head,supplier,measured,band);
  const model=metalFor(auto,head,supplier);
  const error=sample.validationMessage||headField?.validationMessage||density?.validationMessage||(!p.ok||!model.ok?'Check the measurements.':'');
  copy.disabled=!!error;
  $('edMassError').textContent=error;
  if(error){
   for(const id of ['edMassRows','edMassNote','edParts','edScaleDiff','edBenchModel'])$(id).textContent='';
   return
  }
  const basis=p.weighed?'band stock':p.mounting?'band stock and settings':'band stock';
  const scope=label==='Finished band'?'Finished metal':'Metal · '+label.toLowerCase();
  const mount=p.hasStones?(p.weighed?'Weighed settings':'Settings · '+cfg.gems.length):'';
  $('edMassRows').innerHTML=stat(band!=null?'Calibrated band stock':'Band stock',grams(p.stock))+
    (mount?stat(mount,grams(p.mounting)):'')+
    stat('Extra for shaping · '+p.allowance+'%',grams(p.extra))+
    stat('Total to prepare','≈ '+grams(p.total));
  $('edParts').innerHTML='<div class="edFinished">'+stat(scope,'≈ '+grams(p.finished))+'</div>';
  const detail=model.settings.map(({index,kind,mass})=>{
   const g=cfg.gems[index],name=RS.find(kind)?.name||RS.mounts[kind]||RS.position(cfg,index);
   return stat((index+1)+' · '+name+' · '+g.length+' × '+g.width+(g.depth?' × '+g.depth:'')+' mm',mass.toFixed(3)+' g')
  }).join('');
  $('edBenchModel').innerHTML=stat('Model · '+label.toLowerCase(),model.band.toFixed(3)+' g')+
   (detail?stat('Model · settings',model.mounting.toFixed(3)+' g')+detail+
   '<small>Shared rails count once. Weighed settings replace the estimated settings only. No extra is added to weighed parts.</small>':'');
  $('edScaleDiff').innerHTML=(band!=null?delta('Band',band,model.band):'')+
   (p.weighed?delta('Settings',p.mounting,model.mounting):'');
  const extra=metalExclusions(cfg,p)+(band!=null?' Band calibrated to a sample.':'')+(supplier!=null?' Density '+supplier+' g/cm³.':'');
  $('edMassNote').textContent=extra+' Allowance on '+basis+'. Check final weight on a scale.';
  sample.placeholder=grams(model.band);
  if(headField&&!base.weighed)headField.placeholder='Automatic · '+grams(model.mounting);
  note=metal+' · '+dims+'\nPrepare approximately '+grams(p.total)+' including '+p.allowance+'% extra on '+basis+'. '+
   (mount?'Band stock ≈ '+grams(p.stock)+' + settings ≈ '+grams(p.mounting)+' + extra ≈ '+grams(p.extra)+'. ':'')+scope+' ≈ '+grams(p.finished)+'. '+extra+' Confirm the final weight at the studio.'
 }
 for(const el of [sample,headField,density])if(el)el.oninput=calculate;
 calculate();
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(note);toast('Estimate copied')}
  catch{$('edCopyText').textContent=note;$('edCopyText').hidden=false}
 }
}
// Inverse sizing uses the stock estimate, including the client's reserve.
// Search hundredths of a millimetre. A candidate is never applied silently.
function stockTask({model,variant,goal,axis}){
 const weigh=window.ringMetal||window.silverPlan;
 if(!axis)return weigh(model,variant);
 const [min,max]=window.bandMeasurements[axis];
 let low=Math.round(min*100),high=Math.round(max*100),best=null;
 while(low<=high){
  const mid=(low+high)>>1,value=mid/100;
  const p=weigh({...model,[axis]:value},variant);
  if(!p.ok)throw Error('Check the design dimensions.');
  if(p.total<=goal){
   best={value,stock:p.total,band:p.band};low=mid+1
  }else high=mid-1
 }
 return best
}
let mathThread,requestId=0,weightsRun=0;
const jobs=new Map();
function stockRequest(job){
 if(mathThread===undefined){
  try{
   const src=['const window=self;',$('renderer').textContent,$('metalMath').textContent,stockTask.toString(),
    'self.onmessage=({data:{id,job}})=>{try{postMessage({id,value:stockTask(job)})}catch{postMessage({id,failed:true})}}'].join('\n;\n');
   const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
   mathThread=new Worker(url);URL.revokeObjectURL(url);
   mathThread.onmessage=({data})=>{
    const request=jobs.get(data.id);jobs.delete(data.id);
    if(request)data.failed?request.fallback():request.finish(data.value)
   };
   mathThread.onerror=()=>{mathThread?.terminate();mathThread=null;for(const r of jobs.values())r.fallback();jobs.clear()}
  }catch{mathThread=null}
 }
 return new Promise((finish,reject)=>{
  const fallback=()=>setTimeout(()=>{try{finish(stockTask(job))}catch(e){reject(e)}},0);
  if(!mathThread)return fallback();
  const id=++requestId;jobs.set(id,{finish,fallback});
  try{mathThread.postMessage({id,job})}catch{jobs.delete(id);fallback()}
 })
}
function backgroundCards(){
 const run=++weightsRun;
 if(!$('badMeasure').hidden)return;
 document.querySelectorAll('#variants .cardGrams').forEach(el=>{
  const i=+el.dataset.index,{cfg,v}=concept(i);
  function paint(actual){
   if(el.isConnected&&run===weightsRun&&$('badMeasure').hidden){
    el.textContent=actual?.ok?'≈ '+grams(actual.total)+' to prepare':'Check size'
   }
  }
  if(i===selectedIndex())paint(metalFor(cfg,v));
  else stockRequest({model:compact(cfg),variant:v}).then(paint,()=>paint(null))
 })
}
const cash=value=>Number.isFinite(value)?'LKR '+value.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(value)?0:2,maximumFractionDigits:2}):'Ask studio';
const stat=(name,value)=>'<div class="vStat"><span>'+esc(name)+'</span><strong>'+esc(value)+'</strong></div>';
let rates=null,planningTimer,rangeTicket=0,rateTime=0,fetchingRates=null,priceTimer;
const priceLifetime=120000;
const expiredRates=()=>rateTime>0&&Date.now()-rateTime>=priceLifetime;
// Keep a jeweller's entered weight tied to the same geometry, alloy and
// setting. Returning to the weighed design with Undo restores the quote.
function goldShape(design,head){
 const model=window.collectionModel({c:design,variant:head});
 if(!model)return null;
 delete model.c.contours;
 return JSON.stringify([model,design.setting||''])
}
function goldWeight(s,design,head){
 const gold=s.gold;
 if(!gold)return null;
 // A numeric value is a fresh form entry. Older stored drafts have no
 // matching geometry and must be weighed again.
 const weight=typeof gold==='number'?!s.model&&gold:
  gold.shape&&gold.shape===goldShape(design,head)&&gold.weight;
 return Number.isFinite(weight)&&weight>=.001&&weight<=200?weight:null
}
// A market code identifies a centre stone, never a quote or a hold. Keep it
// off the shareable model and detach it when the geometry or colour changes.
function marketShape(design){
 const g=!design?.bare&&design?.gems?.[0];
 return g?JSON.stringify([g.shape,g.width,g.length,g.depth||null,g.color.toLowerCase(),!!g.dome]):''
}
function marketRef(slot,design){
 const m=slot?.market;
 return /^GL-[A-F0-9]{12}$/.test(m?.code)&&m.shape&&m.shape===marketShape(design)?m.code:''
}
const marketPrices=new Map();
function marketLine(slot,design){
 const code=marketRef(slot,design);
 if(!code)return '';
 const row=marketPrices.get(code);
 const price=row&&row.shape===slot.market.shape&&Date.now()-row.time<60000?'USD '+(row.price/100).toFixed(2)+' for the stone only':'Ask us to check availability and price';
 return 'The Gem Lab · '+code+' · '+price+'. No stone reserved.'
}
async function checkMarket(){
 const codes=slots.map(s=>marketRef(s,s.model?.c)).filter(Boolean);
 if(!codes.length)return;
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6000);
 try{
  const res=await fetch('/studio/market',{credentials:'omit',cache:'no-store',redirect:'error',signal:abort.signal});
  const data=res.ok&&await res.json();
  for(const code of codes){
   const item=data?.currency==='USD'&&Array.isArray(data.stones)&&data.stones.find(g=>g.code===code);
   if(!item||!Number.isSafeInteger(item.price)||item.price<=0||item.price>1e10||!/^#[a-f0-9]{6}$/i.test(item.shade)){
    marketPrices.delete(code);continue
   }
   const shape=marketShape({gems:[{...item,color:item.shade}]});
   marketPrices.set(code,{shape,price:item.price,time:Date.now()})
  }
 }catch{for(const code of codes)marketPrices.delete(code)}
 finally{clearTimeout(timer)}
 if(loaded)showMarketLine()
}
function showMarketLine(){
 const text=marketLine(currentSlot(),c);
 let notice=$('marketNote');
 if(!text){notice?.remove();return}
 if(!notice){
  notice=document.createElement('p');notice.id='marketNote';notice.className='vRateSource';
  $('vPlan').after(notice)
 }
 notice.textContent=text
}
function retailStone(g,list){
 const items=list.filter(item=>item.name.toLowerCase()===g.name?.toLowerCase());
 const exact=items.filter(item=>item.shape&&item.shape===g.shape&&item.length===g.length&&item.width===g.width&&
  !!item.dome===!!g.dome&&(!item.color||item.color===g.color)&&(!item.depth||item.depth===g.depth));
 const tinted=exact.filter(item=>item.color);
 if(tinted.length)return tinted.length===1?tinted[0]:null;
 if(exact.length)return exact.length===1?exact[0]:null;
 const generic=items.filter(item=>!item.shape);
 return generic.length===1?generic[0]:null
}
// A shared model can include a public package key. Resolve the current rate,
// including when a photo, preset or undo has changed its stone count.
function designPackage(list,id,design){
 if(id&&(design.bare||id!=='essential'))return list.find(p=>p.id===id);
 if(design.bare)return list.find(p=>p.id==='essential')||list[0];
 return list.find(p=>p.id==='signature')||list.find(p=>p.id!=='essential')
}
function plainBand(design){
 // The editor needs one dormant starter for adding a stone later. No
 // previous accents, setting geometry or mounting weight should reappear.
 const band={...design,bare:true,gems:newRing().gems};
 for(const key of ['setting','mounting','match','turn','shoulderSpan'])delete band[key];
 return band
}
function retail(s,design,head){
 if(!rates||expiredRates())return null;
 const pkg=designPackage(rates.packages,s.pkg,design);
 const lines=[],parts=[];
 let cost=0,unknown=false;
 const line=(label,amount,annotation='')=>{
  if(!Number.isFinite(amount))unknown=true;
  else{amount=Math.round((amount+Number.EPSILON)*100)/100;cost+=amount}
  lines.push(stat(label,annotation||cash(amount)))
 };
 if(!pkg)return null;
 line(pkg.name,pkg.price);
 if(design.metal==='silver'){
  const p=silverFor(design,head);
  if(!p.ok)return null;
  const stock=num(p.total,4),over=Math.max(0,num(stock-pkg.silver,4));
  if(over)line('Extra silver · '+over+' g',Number.isFinite(rates.extraSilverRate)?over*rates.extraSilverRate:null);
  else line('Silver · '+pkg.silver+' g allowance',0,'Included');
  if(!design.bare)parts.push('Package pricing uses band stock and any weighed setting. Estimated setting metal is for planning only.');
 }else{
  const weight=goldWeight(s,design,head);
  const purity=design.goldStandard==='marked'?({9:375,10:417,14:585,18:750,22:916})[design.karat]/1000:design.karat/24;
  const fine=Math.round(weight*purity*10000)/10000;
  line('Gold & labour · '+design.karat+'K',fine>0&&Number.isFinite(rates.goldRate)?fine*rates.goldRate:null);
  if(Number.isFinite(rates.goldRate))parts.push(weight?
   'Based on '+weight+' g of '+design.karat+'K gold ('+fine+' g fine gold at '+(design.goldStandard==='marked'?'marked fineness':'nominal karat')+').':
   'Enter the finished weight for this design to include gold and labour.')
  else parts.push('Ask the studio for today’s gold and labour rate.')
 }
 if(!design.bare){
  const market=marketLine(s,design);
  const gemstones=design.gems.map((g,i)=>!i&&market?null:retailStone(g,rates.gems));
  // One allowance can cover at most one gemstone. Never deduct unused
  // credit from the base price or from another stone.
  let applied=0;
  for(const [i,g] of design.gems.entries()){
   if(i===0&&market){line('Gem Lab stone',null,'Quoted separately');parts.push(market);continue}
   const gem=gemstones[i];line(g.name||'Stone',gem?.price);
   if(i===0&&pkg.gemCredit){
    if(gem)applied=Math.min(pkg.gemCredit,gem.price);
    if(applied)line('Centre stone credit',-applied);
    else parts.push('Up to '+cash(pkg.gemCredit)+' applies to the centre stone once priced.')
   }
  }
  const count=design.gems.length;
  const included=Math.min(count,pkg.includedSettings||0);
  if(included)line('Standard setting',0,'Included');
  if(count>included)line('Setting × '+(count-included),Number.isFinite(rates.settingFee)?rates.settingFee*(count-included):null);
  if(gemstones.some(item=>item&&!item.shape))parts.push('Gem prices are by type. Confirm the size and cut with the studio.')
 }
 if(!design.bare&&(head>1||design.setting||design.gems.some(g=>g.mount&&!['claw','bezel'].includes(g.mount)||g.mountScale&&g.mountScale!==1))){
  line('Special setting work',null);
  parts.push('The studio confirms the setting price after checking the stones and metal.')
 }
 if(design.finish==='hammered')line('Hammered texture',rates.textureFee);
 if(design.engraving?.text)line('Personal engraving',pkg.engraving?0:null,pkg.engraving?'Included':'');
 if(design.engraving?.mark)line('Fingerprint motif',null);
 if(design.inlay)line('Metal inlay',null);
 cost=num(cost,2);
 return {pkg,cost,unknown,html:lines.join('')+stat(unknown?'Priced items only':'Estimated subtotal',cash(cost)),note:parts.join(' ')}
}
function planningBar(){
 showMarketLine();
 const s=currentSlot(),silver=c.metal==='silver',p=silver?metalFor(c,currentHead()):null;
 const valid=$('badMeasure').hidden,goal=s.goal;
 $('vTarget').querySelector('span').textContent=silver?'Design by weight':'Metal needed';
 $('vPlan').style.gridTemplateColumns='repeat(3,minmax(0,1fr))';
 $('vTargetNote').textContent=!silver?'Breakdown':goal?goal+' g limit':'Set silver limit';
 const meter=$('vMeter');
 meter.hidden=!valid||!goal||!p?.ok;
 if(!meter.hidden){
  const delta=goal-p.total;
  meter.classList.toggle('over',delta<0);
  const g=Math.abs(delta)<.005&&delta!==0?'<0.005 g':grams(Math.abs(delta));
  meter.querySelector('span').textContent=grams(p.total)+' of '+goal+' g to prepare · '+g+(delta<0?' over':' left');
  const bar=meter.querySelector('meter');bar.max=goal;bar.value=Math.min(goal,p.total);
  bar.setAttribute('aria-label','Silver to prepare out of '+goal+' grams')
 }
 const quote=valid&&retail(s,c,currentHead());
 $('vEstimateNote').textContent=!valid?'Check size':quote?(quote.unknown||quote.pkg.id!==s.pkg?'From ':'')+cash(quote.cost):'Ask studio';
 $('vInspect').classList.remove('flag');
 $('vSpan').textContent=valid?'Check shape':'Check size';
 clearTimeout(planningTimer);const ticket=++rangeTicket;
 if(valid)planningTimer=setTimeout(()=>{
  if(rangeTicket!==ticket)return;
  const check=inspectRing();
  $('vSpan').textContent=check.notes.length?check.notes.length+' to review':check.range.text;
  $('vInspect').classList.toggle('flag',!!check.notes.length)
 },170)
}
function updatePlanning(){planningBar()}
function inspectRing(){
 const head=currentHead(),model=window.bandSweep(c,head),range=window.bandWidthRange(c,head),notes=[];
 let minGauge=Infinity;
 for(let i=-256;i<=256;i++){
  const a=Math.sign(i||1)*Math.max(model.stop,Math.abs(i)*Math.PI/256),f=model.at(a);
  for(const rail of model.paired?[-1,1]:[0]){
   const t=model.radius(a,f,0,1,rail)-model.radius(a,f,0,-1,rail);
   minGauge=Math.min(minGauge,t)
  }
 }
 if(minGauge<1.1||range.low<1.5)notes.push('A section is narrow or thin. Ask the jeweller to check it before shaping.');
 if(range.high>=8)notes.push('This is a wide band. Try a sizer with a matching width for comfort.');
 const mounts=window.gemMounts(c,head,model);
 if(mounts.some(m=>2*m.across>model.at(m.angle).width*2.5||2*m.span>c.diameter*.65))
  notes.push('A large stone extends beyond the band. Check its support and height.');
 notes.push(...(window.seatConcerns?.(c,head,mounts)||[]));
 if(c.engraving&&(range.low<2||[...c.engraving.text].length>18||model.paired))notes.push('Check that the lettering or motif fits the available surface.');
 return {range,minGauge,notes}
}
function showInspection(){
 const {range,notes,minGauge}=inspectRing();
 show(title('Fit check')+'<div class="vPanel">'+stat('Inside diameter',c.diameter+' mm')+stat('Base width',c.width+' mm')+stat('Actual band width',range.text)+stat('Thinnest centre section',num(minGauge)+' mm')+'</div>'+(notes.length?'<ul>'+notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>':'<p>No concerns flagged by these basic checks.</p>')+'<p>Estimates sample the band around your finger. Have your jeweller confirm fit, stone clearance and strength.</p>'+action('close','Back to design','','primary'),'vDialog')
}
function chooseWeight(){
 const s=currentSlot();
 const goals=[...new Set((expiredRates()?[]:rates?.packages||[]).map(p=>p.silver).filter(n=>Number.isFinite(n)&&n>0&&n<=500))];
 if(!goals.length)goals.push(3,5,8);
 const chips=goals.map(n=>'<button data-budget="'+n+'">'+n+' g</button>').join('');
 show(title('Design by weight')+'<p>Set your limit for 925 silver to prepare. Includes '+(c.allowance??10)+'% extra for shaping. Includes settings and excludes gemstones.</p><div class="vChips">'+chips+'</div><div class="vRow"><label>Available silver (g)<input type="text" inputmode="decimal" required min=".01" max="500" step=".001" id="vGrams" value="'+(s.goal||goals[0])+'"></label><label>Adjust<select id="vSolve"><option value="width">Band width</option><option value="thickness">Thickness</option></select></label></div><div class="vPanel" id="vSuggestion" role="status"></div><div class="vRow"><button class="secondary" id="vTrack">Track only</button><button class="primary" id="vApply">Apply size</button></div><button class="link" id="vUnset">Remove limit</button>','vDialog');
 const input=$('vGrams'),axis=$('vSolve'),display=$('vSuggestion'),apply=$('vApply');
 let request=0,timer;
 function change(){
  const ticket=++request,k=axis.value,goal=RingDecimal.read(input);
  clearTimeout(timer);apply.disabled=true;$('vTrack').disabled=!goal;
  for(const b of modal.querySelectorAll('[data-budget]'))b.setAttribute('aria-pressed',+b.dataset.budget===goal);
  if(!goal){display.textContent=input.validationMessage;return}
  display.textContent='Finding a size…';
  timer=setTimeout(async()=>{
   try{
    const fit=await stockRequest({model:compact(c),variant:currentHead(),goal,axis:k});
    if(!display.isConnected||ticket!==request)return;
    if(!fit){display.textContent='This design needs more silver. Try the other measurement, simplify the band or raise the limit.';return}
    const draft={...c,[k]:fit.value};
    display.innerHTML=stat('Suggested width × thickness',draft.width+' × '+draft.thickness+' mm')+stat('Finished band',grams(fit.band))+stat('Prepare',grams(fit.stock))+'<small>Finger size stays at Ø '+c.diameter+' mm. Recheck fit after applying.</small>';
    apply.disabled=false;
    apply.onclick=()=>{
     if(ticket!==request||!display.isConnected)return;
     const check=metalFor(draft,currentHead());
     if(!check.ok||check.total>goal){display.textContent='Please recheck this limit.';return}
     c=draft;s.goal=goal;redraw();close();toast('Dimensions updated. Use Undo to go back.')
    }
   }catch{if(display.isConnected)display.textContent='Could not calculate a size. Try a different amount.'}
  },105)
 }
 for(const b of modal.querySelectorAll('[data-budget]'))b.onclick=()=>{input.value=b.dataset.budget;change()};
 input.oninput=axis.onchange=change;
 $('vTrack').onclick=()=>{s.goal=RingDecimal.read(input);consultChanged();close()};
 $('vUnset').onclick=()=>{s.goal=null;consultChanged();close()};
 change()
}
function refreshExpiredRates(){
 if(!expiredRates()||document.hidden||navigator.onLine===false)return;
 getRates()
}
async function getRates(){
 if(fetchingRates)return fetchingRates;
 fetchingRates=(async()=>{
  const previous=rates,control=new AbortController(),timer=setTimeout(()=>control.abort(),7000);
  clearTimeout(priceTimer);
  try{
   const opts={cache:'no-store',credentials:'omit',redirect:'error',signal:control.signal};
   // A static site preview or an older deployment may only have the menu.
   let r=await fetch('/studio/menu',opts).catch(()=>null);
   if(!r?.ok || !r.headers.get('content-type')?.includes('application/json'))r=await fetch('/studio/rates.json',opts);
   if(!r.ok)throw Error();
   const next=await r.json();
   if(next.currency!=='LKR'||!Array.isArray(next.packages)||!Array.isArray(next.gems))throw Error();
   if(navigator.onLine===false)throw Error();
   rates=next;rateTime=Date.now();
   priceTimer=setTimeout(refreshExpiredRates,priceLifetime+10)
  }catch{rates=null;rateTime=0}finally{clearTimeout(timer)}
  if(loaded)planningBar();
  window.dispatchEvent(new Event('studio-rates'));
  // A price change while the dialog is open must never leave an old
  // subtotal and an enabled confirmation button on screen.
  if(previous&&JSON.stringify(previous)!==JSON.stringify(rates)){
   if($('vPackage'))estimateDialog(true,{pkg:$('vPackage').value,gold:$('vGold')?.value,keep:$('sevenKeep')?.getAttribute('aria-pressed')==='true',track:$('vTrackPackage')?.checked});
   else if($('vStoneList')||$('sixTwin'))openStockGems(true,+($('vSeats')?.value||$('sixTwin')?.dataset.seat||0))
  }
  return rates
 })();
 try{return await fetchingRates}finally{fetchingRates=null}
}
function refreshEstimate(open){
 const wait=$('vWaitRates');
 if(!wait)return;
 getRates().then(()=>{if(wait.isConnected)open(true)})
}
function rateSourceLine(){
 if(rates?.source==='website')return '<div class="vRateSource">Website menu · Confirm final price with the studio</div>';
 if(rates?.source==='studio')return '<div class="vRateSource">Studio rates · Per person</div>';
 return ''
}
function estimateDialog(fresh=false,pending){
 if(invalidPlan())return;
 if(fresh!==true&&(!rates||expiredRates())){
  show(title('Studio estimate')+'<p id="vWaitRates" role="status">Checking current prices…</p>','vDialog');
  refreshEstimate(estimateDialog);return
 }
 const s=currentSlot(),list=rates?.packages;
 if(!list?.length){
  show(title('Studio estimate')+'<p>Ask the studio for a quote. '+(rates?'No packages are published for estimates.':'Reconnect to check current rates.')+'</p><div class="vPanel">'+stat('Metal',metalName(c))+stat('Band',c.width+' × '+c.thickness+' mm')+stat('Total to prepare','≈ '+grams(metalFor(c,currentHead()).total))+'</div><button class="secondary" id="vRetry">Refresh rates</button>','vDialog');
  $('vRetry').onclick=async e=>{const b=e.currentTarget;b.disabled=true;await getRates();if(b.isConnected)estimateDialog(true)};return
 }
 const goldForm=c.metal!=='silver'&&Number.isFinite(rates.goldRate);
 const choice=pending?.pkg??designPackage(list,s.pkg,c)?.id;
 const missing=!list.some(p=>p.id===choice);
 const notice=missing&&!choice&&!c.bare&&list.every(p=>p.id==='essential')?'Only plain bands are priced right now. Ask the studio about this design.':
  missing?'This package is no longer available. Choose another to estimate this ring.':
  pending?'Rates updated. Check the new estimate before confirming.':'';
 const customLimit=s.goal&&list.find(p=>p.id===s.pkg)?.silver!==s.goal;
 const track=c.metal==='silver'&&customLimit?'<label class="vAllow"><input type="checkbox" id="vTrackPackage">Replace my '+s.goal+' g limit with this allowance</label>':'';
 show(title('Studio estimate')+rateSourceLine()+(notice?'<p role="status">'+notice+'</p>':'')+'<label>Workshop per person<select id="vPackage">'+(missing?'<option selected disabled value="">Choose a package</option>':'')+list.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select></label><div id="sevenPackage"></div><p id="vBenefits"></p>'+track+
  (goldForm?'<label>Finished gold weight (g)<input type="text" id="vGold" min=".001" max="200" inputmode="decimal" step=".001" placeholder="Ask your jeweller"></label>':'')+
  '<div class="vPanel" id="vQuote" aria-live="polite"></div><p id="vTerms"></p><div class="vRow"><button class="secondary" id="vDismiss">Cancel</button><button id="vAccept" class="primary">Use package</button></div>','vDialog');
 const select=$('vPackage'),gold=$('vGold');
 if(choice&&!missing)select.value=choice;
 if(gold)gold.value=pending?.gold??goldWeight(s,c,currentHead())??'';
 if(pending?.track&&$('vTrackPackage'))$('vTrackPackage').checked=true;
 const original={cfg:c,v:currentHead()},examples={essential:sevenPackage('essential',c),signature:sevenPackage('signature',c),ceremony:sevenPackage('ceremony',c)};
 const weights=new Map([[original,goldWeight(s,c,currentHead())??'']]);
 let selected,keep=pending?.keep??null;
 function preview(pkg){
  const essential=pkg.id==='essential',trio=pkg.id==='ceremony';
  const canChoose=trio||pkg.id==='signature'&&c.bare;
  const preserve=keep??(s.pkg===pkg.id||!c.bare&&(!trio||c.gems.length>=3));
  const next=essential&&!c.bare||canChoose&&!preserve?examples[pkg.id]:original;
  if(selected===next&&$('sevenPackage').dataset.pkg===pkg.id)return;
  if(gold){
   if(selected)weights.set(selected,gold.value);
   gold.value=(!selected?pending?.gold:null)??weights.get(next)??''
  }
  selected=next;
  const label=trio?'Three stones':'One stone';
  const area=$('sevenPackage');area.dataset.pkg=pkg.id;
  area.innerHTML='<canvas width="640" height="344" aria-label="'+(next.cfg.bare?'Band only':next.cfg.gems.length+' stone ring')+'"></canvas>'+
   (canChoose?'<div class="sevenSwitch"><button id="sevenExample" aria-pressed="'+(next!==original)+'">'+label+'</button><button id="sevenKeep" aria-pressed="'+(next===original)+'">Keep my ring</button></div>':'')+
   (trio?'<small>Design example · extra stones and settings may cost more.</small>':'');
  const t=area.firstChild;
  StudioDisplay.exportView(t,next,sevenPose,{current:()=>t.isConnected}).catch(()=>{if(t.isConnected)t.replaceWith('Preview unavailable')});
  if(canChoose){
   $('sevenExample').onclick=()=>{keep=false;calculate()};
   $('sevenKeep').onclick=()=>{keep=true;calculate()}
  }
 }
 function calculate(){
  const pkg=list.find(p=>p.id===select.value);
  if(!pkg){
   $('vBenefits').textContent=$('vQuote').textContent=$('vTerms').textContent='';
   $('vAccept').disabled=true;return
  }
  preview(pkg);
  const essential=pkg.id==='essential',remove=essential&&!c.bare;
  const q=retail({pkg:select.value,gold:gold?RingDecimal.read(gold):null},selected.cfg,selected.v);
  $('vBenefits').textContent=[essential?'Band only':'',c.metal==='silver'?pkg.silver+' g silver':'Gold charged separately',!essential&&pkg.gemCredit?'Up to '+cash(pkg.gemCredit)+' for the centre stone':'',!essential&&pkg.includedSettings?'One standard setting':'',pkg.engraving?'Personal engraving':''].filter(Boolean).join(' · ')+
   (remove?'. Switching to Essential removes all stones and settings from this ring.':'');
  $('vAccept').textContent=remove?'Use band only':selected!==original&&pkg.id==='ceremony'?'Use three stones':'Use package';
  $('vQuote').innerHTML=q?.html||(expiredRates()?'Checking current prices…':'Check measurements.');
  const stock=metalFor(selected.cfg,selected.v);
  const stockNote=stock?.ok?'Prepare ≈ '+grams(stock.total)+' of '+metalName(selected.cfg)+' including '+stock.allowance+'% extra. '+metalExclusions(selected.cfg,stock):'';
  $('vTerms').textContent=[gold?.validationMessage,stockNote,q?.note,q?.unknown?'Items marked “Ask studio” are excluded.':'','Per person. The studio confirms your final quote.'].filter(Boolean).join(' ');
  $('vAccept').disabled=!q||!!gold&&!gold.validity.valid
 }
 select.onchange=()=>{keep=null;calculate()};if(gold)gold.oninput=calculate;
 $('vAccept').onclick=()=>{
  if(expiredRates()){
   $('vAccept').disabled=true;
   getRates().then(()=>{if(select.isConnected)calculate()});return
  }
  const changed=selected!==original;
  if(changed){c=selected.cfg;v=activeHead=selected.v;rack=null;liveField=null;stageKey=null;s.gold=null}
  s.pkg=select.value;
  if(c.metal==='silver'&&(!customLimit||$('vTrackPackage')?.checked))s.goal=list.find(p=>p.id===s.pkg).silver||null;
  if(gold){
   const weight=RingDecimal.read(gold);
   s.gold=weight?{weight,shape:goldShape(c,currentHead())}:null
  }
  close();
  if(changed)redraw();else consultChanged()
 };
 $('vDismiss').onclick=close;calculate()
}
function gemForStock(item,index){
 const original=c.gems[index]||{length:3,width:3,shape:'round'};
 const color=stones.find(([name])=>name===item.name)?.[1];
 if(!color)return null;
 const g={...original,color:item.color||color,name:item.name};
 if(item.shape){
  g.shape=item.shape;g.length=item.length;g.width=item.width;g.dome=item.dome;
  if(item.depth)g.depth=item.depth;else delete g.depth;
  delete g.edge;delete g.traceCut;delete g.beforeRound
 }else g.dome=['Moonstone','Opal','Cat’s eye','Pearl'].includes(item.name);
 for(const key of ['tile','texture','textureId','fromPhoto','picked'])delete g[key];
 if(index)g.side=seatName(c,index);
 return g
}
const browseGemLab='<p><a href="/gemstones/#live-stones" target="_blank" rel="noopener noreferrer">Browse The Gem Lab ↗</a> · Preview a stone in a new design</p>';
function openStockGems(fresh=false,target=0){
 if(invalidPlan())return;
 if(fresh!==true&&(!rates||Date.now()-rateTime>30000)){
  show(title('Studio gemstones')+'<p id="vWaitRates" role="status">Checking available stones…</p>','vDialog');
  refreshEstimate(()=>openStockGems(true,target));return
 }
 const items=rates?.gems||[];
 if(!items.length){
  show(title('Studio gemstones')+'<p>'+(!rates?'Connect to check availability.':rates.source==='studio'?'No available stones are listed right now.':'The studio has not published a live gemstone list.')+' Try a colour on your ring and confirm the actual stone in person.</p>'+browseGemLab+'<div class="vRow"><button class="secondary" id="vStockRetry">Check again</button><button id="vColourChoice" class="primary">Preview colours</button></div>','vDialog');
  $('vColourChoice').onclick=()=>gemEditor(target);
  $('vStockRetry').onclick=async e=>{const b=e.currentTarget;b.disabled=true;await getRates();if(b.isConnected)openStockGems(true,+($('vSeats')?.value||target))};
  return
 }
 const positions=c.bare?[0]:Array.from({length:Math.min(c.gems.length+1,7)},(_,i)=>i);
 show(title('Studio gemstones')+'<div class="vRateSource">In stock · Subject to studio confirmation</div><label>Position<select id="vSeats">'+positions.map(i=>'<option value="'+i+'">'+(i?(c.gems[i]?'Replace ':'Add ')+seatLabel(c,i)+' accent':'Centre stone')+'</option>').join('')+'</select></label>'+
  '<div id="vStoneList"></div><p>Tap a stone to see it on your ring. Colour and fit are approximate. Confirm the actual stone at the studio.</p>'+browseGemLab+'<button class="link" id="vStockRetry">Refresh availability</button>','vDialog');
 const holder=$('vStoneList'),seat=$('vSeats');
 function populate(){
  const index=+seat.value;
  const subset=items.filter(item=>(index===0||!item.length||Math.max(item.length,item.width||0)<=8)&&stones.some(([name])=>name===item.name));
  holder.innerHTML=subset.length?'':'<p>These accents need stones no larger than 8 mm.</p>';
  const draw=[];
  for(const item of subset){
   const g=gemForStock(item,index),b=document.createElement('button');
   const size=item.shape?cutLabel(g.shape)+' · '+dims(g)+(g.dome?' · Dome':''):'Use your dimensions · Confirm size';
   b.innerHTML='<canvas width="84" height="84"></canvas><span>'+esc(g.name)+'<small>'+esc(size)+'</small></span><b>'+cash(item.price)+'</b>';
   b.onclick=()=>{
    if(item.shape&&Math.max(item.length,item.width)>(index?8:18))return;
    const gems=c.bare?[]:c.gems.slice();gems[index]=g;
    const next={...c,gems,bare:false};delete next.mounting;
    const v=activeHead??c.match??0;
    if(!index&&!c.bare)next.shoulderSpan=window.bandFootprint(c,v);
    show(title(esc(g.name))+'<canvas id="sixTwin" tabindex="0" aria-label="Rotate the preview"></canvas><div class="vPanel">'+
     stat('Cut',esc(cutLabel(g.shape))+(g.dome?' · Dome':''))+stat('Size',esc(dims(g)))+(item.depth?stat('Depth',item.depth+' mm'):'')+
     stat('Stone price',cash(item.price))+'</div><p>'+ (item.shape?'From stock measurements. ':'Uses your design dimensions. ')+(item.color?'Studio colour sample. ':'Illustrative colour. ')+
     'Check the original stone at the studio.</p><div class="vRow"><button class="secondary" id="sixBack">'+tr('back')+'</button><button class="primary" id="sixUse">'+sixLabel(7)+'</button></div>','vDialog');
    $('sixTwin').dataset.seat=index;
    StudioDisplay.rotate($('sixTwin'),{cfg:next,v},index||g.seatAngle!=null?{...viewData[0],az:window.gemMounts(next,v)[index].angle}:viewData[0]);
    $('sixBack').onclick=()=>openStockGems(true,index);
    $('sixUse').onclick=()=>{c=next;rack=null;redraw();close();toast(g.name+' added to your design.')}
   };
   holder.append(b);draw.push([b.querySelector('canvas'),g])
  }
  const next=()=>{
   for(let n=0;n<2&&draw.length;n++){
    const [t,g]=draw.shift();
    if(!t.isConnected)return;
    stoneTile(t,g)
   }
   if(draw.length)requestAnimationFrame(next)
  };
  requestAnimationFrame(next)
 }
 if(positions.includes(target))seat.value=target;
 seat.onchange=populate;populate();
 $('vStockRetry').onclick=async e=>{const b=e.currentTarget;b.disabled=true;await getRates();if(b.isConnected)openStockGems(true,+($('vSeats')?.value||target))}
}
function installPlanning(){
 window.studioPricing={get rates(){return rates},refresh:getRates,quote:retail,inventory:openStockGems,estimate:estimateDialog};
 document.addEventListener('visibilitychange',refreshExpiredRates);
 $('vTarget').onclick=()=>{if(!invalidPlan())c.metal==='silver'?chooseWeight():weightPanel()};
 $('vInspect').onclick=()=>{if(!invalidPlan())showInspection()};
 $('vEstimate').onclick=()=>estimateDialog();
 $('sizing').addEventListener('input',()=>{if(loaded&&!$('badMeasure').hidden)planningBar()});
 getRates()
}
