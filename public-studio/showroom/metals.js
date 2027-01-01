import '../designer/render.js';
import '../designer/silver-plan.js';
import {calculateGold, goldKarats, markedFineness, goldBlendNote} from '../lib/recipes.js';

// Match the studio designer's US sizing chart and retain a single inner
// diameter, including its half-size precision, when the display unit changes.
const us=window.bandMeasurements.usSizes;
const short=(n,d=2)=>String(+n.toFixed(d));
const grams=ug=>short(ug/1e6,6)+' g';
const pct=n=>short(100*n,2)+'%';
const clean=s=>s.trim().replace(/[,，。．٫]/g,'.');
const arrow='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
const turn='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 17c-4-1-7-3-7-5 0-3 4-5 10-5s10 2 10 5c0 2-2 4-6 5m2-3-3 3 3 3"/></svg>';
const reset='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5v6h6M3 11a9 9 0 1 1 3 8"/></svg>';
const swatches={'Fine gold':'#d8a343',Silver:'#9eafb8',Copper:'#b96945',Zinc:'#565864','White master alloy':'#79858c'};
const field=(name,value,unit='mm')=>`<span class="mt-entry"><input type="text" name="${name}" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="14" required value="${value}"><span>${unit}</span></span>`;
const sizeField=(unit,d)=>{
 if(unit!=='us')return field('size',unit==='circ'?short(Math.PI*d):short(d,3));
 const match=us.some(([,mm])=>mm===d);
 return '<select name="size">'+(match?'':`<option value="${d}">Ø ${short(d,3)} mm</option>`)+
  us.map(([n,mm])=>`<option value="${mm}" ${mm===d?'selected':''}>US ${n}</option>`).join('')+'</select>';
};
const choices=(name,values,labels,current)=>`<div class="mt-choices">${values.map((v,i)=>`<button type="button" data-field="${name}" data-val="${v}" aria-pressed="${v===current}">${labels[i]}</button>`).join('')}</div>`;

function swatchBar(rows,total){
 let offset=0;
 return '<svg class="mt-track" viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">'+rows.map(({name,weight})=>{
  const w=weight/total*100;offset+=w;
  return `<rect width="${w}" height="1" x="${offset-w}" fill="${swatches[name]}"/>`;
 }).join('')+'</svg>';
}
function preview(canvas){
 const motion=window.ringMotion();
 let ring,last='',elev=.49,roll=-.23,drag,frame,detail,quick=false,orbit={};
 function draw(){
  frame=null;
  if(!canvas.isConnected||!ring)return;
  const width=quick?motion.size:736;
  if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width*.65)}
  const now=performance.now();
  window.drawRing(canvas,ring,0,{elev,roll,quick,zoom:.9,orbit});
  if(quick){
   motion.sample(performance.now()-now);
   if(!drag)detail=setTimeout(()=>queue(false),150)
  }
 }
 function queue(interactive=true){
  clearTimeout(detail);quick=interactive;
  if(!frame)frame=requestAnimationFrame(draw)
 }
 function rotate(x,y){
  roll-=x*.011;
  elev=Math.max(-1.55,Math.min(1.55,elev+y*.012));queue();
 }
 canvas.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);drag=e;
 };
 canvas.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId)return;
  rotate(e.clientX-drag.clientX,e.clientY-drag.clientY);drag=e;
 };
 canvas.onlostpointercapture=()=>{drag=null;queue()};
 canvas.onkeydown=e=>{
  const delta={ArrowUp:[0,-10],ArrowDown:[0,10],ArrowLeft:[-10,0],ArrowRight:[10,0]}[e.key];
  if(delta){e.preventDefault();rotate(...delta)}
 };
 return model=>{
  const key=JSON.stringify(model);
  if(key!==last){ring={...model};last=key;orbit={};queue()}
 };
}

const profiles=['flat','round','knife'];
const profileNames=['Flat','Rounded','Knife edge'];
const silverInputs=()=>`
 <div class="mt-pair">
  <label>Ring size<select name="units"><option value="mm">Diameter</option><option value="circ">Around finger</option><option value="us">US size</option></select></label>
  <label><span data-size-name>Diameter</span><span data-size-field>${sizeField('mm',17.3)}</span></label>
  <label>Band width${field('width',3)}</label><label>Thickness${field('thickness',1.5)}</label>
 </div>
 <fieldset><legend>Band shape</legend>
  ${choices('profile',profiles,profileNames.map((label,i)=>
   `<svg aria-hidden="true" viewBox="0 0 32 16"><path d="${window.sectionContour(profiles[i],29,13,16,8)}"/></svg>${label}`),'flat')}
 </fieldset>`;
const goldInputs=`
 <fieldset><legend>Gold purity</legend>${choices('karat',goldKarats,goldKarats.map(k=>k+'K'),18)}</fieldset>
 <fieldset class="mt-colours"><legend>Gold colour</legend>${choices('colour',['yellow','rose','red','white'],['Yellow gold','Rose gold','Red gold','White gold'],'yellow')}<small data-mix-note hidden>Choose 9K, 10K, 14K or 18K for a white gold estimate.</small></fieldset>
 <div class="mt-pair">
  <label>Start with<select name="basis"><option value="batch">Total mix</option><option value="fine">Fine gold</option></select></label>
  <label><span data-weight>Mix weight</span>${field('amount',5,'g')}</label>
 </div>
 <label data-standard hidden>Gold content<select name="standard"></select></label>`;

// The dimension illustrations use the same physical profile as the 3D model.
function workshop(){
 const plate=(title,label,body,art)=>`<article>
   <svg viewBox="0 0 200 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${art}</svg>
   <h3>${title}</h3><div class="mt-reading" data-guide="${label}"></div><p>${body}</p>
  </article>`;
 return `<section class="mt-guide"><h2><span>How to read your ring</span><button type="button" class="appOnly" aria-expanded="false" aria-controls="measureSteps">How to read your ring</button></h2><div class="mt-steps" id="measureSteps">
  ${plate('Find your fit','fit','Measure straight across the opening of a ring that fits. Leave the metal edges out.',`
   <circle cx="100" cy="50" r="43" class="mt-metal"/>
   <circle cx="100" cy="50" r="35" fill="#faf8f3"/>
   <path class="mt-dim" d="M65 50h70m-63-4-7 4 7 4m56-8 7 4-7 4"/>`)}
  ${plate('Choose the shape','shape','Width runs along your finger. Thickness is how far the band rises above your skin.',`
   <path class="mt-metal" data-profile-cut/>
   <path class="mt-dim" data-cut-lines/>`)}
  ${plate('Allow for shaping','strip','The band starts as a strip. Shaping and polishing remove a little silver, so we prepare extra.',`
   <path class="mt-metal" d="m14 35 130 0 12-10H26ZM14 35v12h130l12-10V25l-12 10H14M144 35v12"/>
   <path d="m145 35 12-10h28l-12 10v12h-28Zm28 0 12-10v12l-12 10" stroke="#9b6544" fill="#e5c9a7"/>
   <path class="mt-dim" d="M14 61v14m130-14v14M14 68h130m-124-4-6 4 6 4m118-8 6 4-6 4"/>`)}
  ${plate('Understand 925','alloy','Sterling silver contains 92.5% silver by weight. In this mix, copper makes up the rest.',`
   <circle cx="100" cy="50" r="36" fill="none" stroke="#b4bec5" stroke-width="12"/>
   <circle cx="100" cy="50" r="36" fill="none" stroke="#b96945" stroke-width="12" stroke-dasharray="16.965 300" transform="rotate(-117 100 50)"/>
   <text x="100" y="58" text-anchor="middle" fill="#49352a" font-family="Georgia,serif" font-size="25" stroke="none">925</text>`)}
 </div></section>`;
}
function updateGuide(section,ring,p){
 const {width:w,thickness:t,profile,diameter}=ring;
 const set=(name,txt)=>{section.querySelector('[data-guide="'+name+'"]').textContent=txt};
 set('fit',short(diameter,3)+' mm inside');
 set('shape',short(w)+' mm wide · '+short(t)+' mm thick');
 set('strip','About '+p.length.toFixed(1)+' mm of strip');
 set('alloy','Silver + copper');
 const scale=Math.min(114/w,54/t),x=88,y=56,W=w*scale,H=t*scale;
 section.querySelector('[data-profile-cut]').setAttribute('d',window.sectionContour(profile,W,H,x,y));
 section.querySelector('[data-cut-lines]').setAttribute('d',
  `M${x-W/2} ${y-H/2-13}h${W}m0 -4v8m-${W} -8v8 M${x+W/2+13} ${y-H/2}v${H}m-4 0h8m-8 -${H}h8`);
}
function silverResults(p){
 return `<div class="mt-totals"><div>Finished ring<strong>≈ ${p.band.toFixed(2)} g</strong></div><div>To prepare<strong>≈ ${p.total.toFixed(2)} g</strong></div></div>
 <p class="mt-hint">${p.stock.toFixed(2)} g of sterling strip + 10% for shaping. Check the fit with a sizer as wide as your band.</p>
 <details><summary>How much fine silver?</summary><p>To prepare this much sterling silver, start with about <b>${p.fine.toFixed(3)} g of 999 silver</b> and <b>${p.copper.toFixed(3)} g of copper</b>.</p></details>`;
}
function goldResults(p,colour,karat){
 return `<div class="mt-total"><span>Total mix</span><strong>${grams(p.total)}</strong></div>${swatchBar(p.rows,p.total)}
 <dl>${p.rows.map(({name,weight})=>`<div><dt><i style="background:${swatches[name]}"></i>${name}</dt><dd>${pct(weight/p.total)}</dd><dd>${grams(weight)}</dd></div>`).join('')}</dl>
 <p class="mt-hint">${goldBlendNote(colour,karat)||'Example blend by weight. Your jeweller confirms the final colour.'}</p>`;
}

export function mountMetal(root,kind,editor){
 const gold=kind==='gold';
 const ring={metal:gold?'yellow':'silver',karat:18,bare:true,gems:[],style:'classic',finish:'polished',profile:gold?'round':'flat',diameter:17.3,width:gold?4:3,thickness:1.5};
 root.innerHTML=`<section class="mt-shell ${gold?'mt-gold':'mt-silver'}">
  <div class="mt-title"><div><h1>${gold?'Gold mix':'Silver guide'}</h1>
   <p>${gold?'Choose a colour and karat to see what goes into the gold.':'Try different sizes and shapes to estimate the weight of a silver band.'}</p></div><button type="button" data-reset>${reset}Reset</button></div>
  <div class="mt-card">
   <div class="mt-visual">
    <div class="mt-meta"></div>
    <canvas aria-label="Ring preview. Drag or use arrow keys to turn the ring." tabindex="0"></canvas>
    <span class="mt-rotate">${turn}Drag to turn</span>
    <div class="mt-blend">${gold?'':swatchBar([{name:'Silver',weight:925},{name:'Copper',weight:75}],1000)+'<div class="mt-key"><span>92.5% silver</span><span>7.5% copper</span></div>'}</div>
   </div>
   <div class="mt-info">
    ${gold?goldInputs:silverInputs()}
    <div class="mt-error" role="status" hidden></div>
    <div class="mt-result" aria-live="polite" aria-atomic="true"></div>
    <a class="mt-link" hidden>${gold?'Design in this gold':'Design this ring'}${arrow}</a>
   </div>
  </div>
  ${gold?'':workshop()}
 </section>`;
 const section=root.firstElementChild;
 const $=sel=>section.querySelector(sel);
 const input=name=>$('[name="'+name+'"]');
 const result=$('.mt-result'),error=$('.mt-error'),link=$('.mt-link');
 const help=$('.mt-guide button');
 if(help)help.onclick=()=>{
  const open=help.getAttribute('aria-expanded')!=='true';
  help.setAttribute('aria-expanded',String(open));
  if(open)help.scrollIntoView({block:'start'})
 };
 const show=preview($('canvas'));
 const standard=input('standard');
 const settings={karat:18,colour:'yellow'};
 let unit='mm',sizeEdited=false;
 function fail(el,message){
  if(el)el.setAttribute('aria-invalid','true');
  throw new Error(message)
 }
 function measure(name,label,min,max,places=2){
  const el=input(name),s=clean(window.bandMeasurements.text(el.value)),n=Number(s);
  if(!/^(?:\d+|\d*\.\d+)$/.test(s)||n<min||n>max)fail(el,`Enter ${label} between ${min} and ${max} mm.`);
  if((s.split('.')[1]||'').replace(/0+$/,'').length>places)fail(el,`Use up to ${places} decimal places for ${label}.`);
  return n;
 }
 function recalc(){
  section.querySelectorAll('[aria-invalid]').forEach(n=>n.removeAttribute('aria-invalid'));
  try{
   if(gold){
    const {colour,karat}=settings;
    $('[data-val="22"]').disabled=colour==='white';
    $('[data-val="white"]').disabled=karat===22;
    $('[data-mix-note]').hidden=karat!==22&&colour!=='white';
    const marked=!standard.parentElement.hidden&&standard.value==='marked';
    Object.assign(ring,{metal:colour,karat});
    show(ring);
    const purity=marked?markedFineness[karat]/1000:karat/24;
    $('.mt-meta').textContent=karat+'K '+colour+' gold';
    $('.mt-blend').innerHTML=`<strong>${pct(purity)} fine gold</strong><span>${marked?markedFineness[karat]+' parts per 1,000':karat+' parts out of 24'} · Colour preview</span>`;
    $('[data-weight]').textContent=input('basis').value==='fine'?'Fine gold weight':'Mix weight';
    const amount=input('amount');
    let mix;
    try{mix=calculateGold({amount:clean(amount.value),unit:'g',basis:input('basis').value,colour,karat,marked})}
    catch(e){fail(amount,e.message)}
    result.innerHTML=goldResults(mix,colour,karat);
   }else{
    const limits=window.bandMeasurements;
    let diameter=ring.diameter;
    if(sizeEdited){
     if(unit==='us')diameter=Number(input('size').value);
     else if(unit==='circ')diameter=limits.fromCircumference(measure('size','a circumference',...limits.circumference));
     else diameter=measure('size','a diameter',...limits.diameter,3);
    }
    const width=measure('width','a band width',...limits.width), thickness=measure('thickness','a thickness',...limits.thickness);
    Object.assign(ring,{diameter,width,thickness});
    const p=window.silverPlan(ring);
    if(!p.ok)fail(null,'Check the ring measurements.');
    show(ring);
    $('.mt-meta').textContent='925 sterling silver';
    const open=!!$('details[open]');
    result.innerHTML=silverResults(p);$('details').open=open;
    updateGuide(section,ring,p);
   }
   const {metal,diameter,width,thickness,profile,karat}=ring;
   link.href=editor('designer',{metal,diameter,width,thickness,profile,...(gold?{karat,goldStandard:!standard.parentElement.hidden&&standard.value==='marked'?'marked':'nominal'}:{})});
   link.hidden=false;
   error.hidden=true;result.hidden=false;
   section.classList.remove('mt-invalid');
  }catch(e){
   error.textContent=e.message;error.hidden=false;result.hidden=true;link.hidden=true;
   section.classList.add('mt-invalid');
   if(!gold)section.querySelectorAll('[data-guide]').forEach(n=>{n.textContent=''});
  }
 }
 function swapUnit(){
  unit=input('units').value;sizeEdited=false;
  $('[data-size-name]').textContent={mm:'Diameter',circ:'Around finger',us:'Approx. size'}[unit];
  $('[data-size-field]').innerHTML=sizeField(unit,ring.diameter);
 }
 section.oninput=e=>{
  if(e.target.tagName!=='INPUT')return;
  if(e.target.name==='size')sizeEdited=true;
  recalc();
 };
 section.onchange=e=>{
  if(e.target.tagName!=='SELECT')return;
  if(e.target.name==='units')swapUnit();
  if(e.target.name==='size')sizeEdited=true;
  recalc();
 };
 section.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur()};
 section.onclick=e=>{
  if(e.target.closest('[data-reset]')){mountMetal(root,kind,editor);root.querySelector('[data-reset]').focus({preventScroll:true});return}
  const btn=e.target.closest('[data-field]');
  if(!btn)return;
  const {field,val}=btn.dataset;
  if(field==='karat'&&+val!==settings.karat){
   const k=+val,mark=markedFineness[k];settings.karat=k;
   standard.parentElement.hidden=mark/1000===k/24;
   standard.innerHTML=`<option value="nominal">${k}/24 · ${pct(k/24)}</option><option value="marked">${mark}/1,000 · ${pct(mark/1000)}</option>`;
  }
  if(field==='colour')settings.colour=val;
  if(field==='profile')ring.profile=val;
  btn.parentElement.querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',String(btn===n)));
  recalc();
 };
 recalc();
}
