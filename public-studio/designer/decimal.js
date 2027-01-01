// Numeric keyboards may send either separator. Keep the text in the field
// until the user has entered a complete measurement. Never strip punctuation
// to "fix" a number, as this would turn a 1,3 mm band into a 13 mm band.
(()=>{
'use strict';
const selector='input[inputmode="decimal"][type="text"]';
const normalise=raw=>raw.replace(/[,\u066b\uff0c\uff0e]/g,'.');
function parse(text,min,max,step,required=false){
 text=normalise(text);
 if(!text&&!required)return {value:null};
 if(!/^(?:\d+|\d*\.\d+)$/.test(text))return {error:'format'};
 const places=String(step).split('.')[1]?.length||0;
 if((text.split('.')[1]||'').replace(/0+$/,'').length>places)return {error:'precision',places};
 const value=Number(text);
 if(!Number.isFinite(value)||value<Number(min)||value>Number(max))return {error:'range'};
 return {value}
}
function read(el){
 if(el.disabled){el.setCustomValidity('');return null}
 const band=['width','thickness','diameter'].includes(el.dataset.measure)||el.id==='zoneWidth'||el.id==='zoneThickness';
 const result=parse(band?window.bandMeasurements.text(el.value):el.value,el.min,el.max,el.step,el.required);
 const message=result.error==='format'?'Enter a number with a dot or comma.':
  result.error==='precision'?'Use up to '+result.places+' decimal place'+(result.places===1?'':'s')+'.':
  result.error==='range'?'Enter '+Number(el.min)+' to '+Number(el.max)+'.':'';
 el.setCustomValidity(message);
 return result.value??null
}
window.RingDecimal={parse,read,normalise};
if(typeof document==='undefined')return;
// Validate before listeners on the gem editor, sizing panel or bench read
// the value. Keep the original caret (including edits in the middle).
document.addEventListener('input',e=>{
 const el=e.target;
 if(!el.matches(selector))return;
 let text=normalise(el.value);
 if(e.inputType==='insertFromPaste'||e.inputType==='insertText'&&e.data?.length>1){
  text=text.trim();
  if(el.closest('#planInputs,#calibration,.triple,.zNumbers')||el.dataset.metric||
     el.dataset.stock&&el.dataset.stock!=='silver')text=text.replace(/^(\d*\.?\d+)\s*mm$/i,'$1')
 }
 if(text!==el.value){
  const start=el.selectionStart,end=el.selectionEnd;
  el.value=text;el.setSelectionRange(start,end)
 }
 read(el)
},true);

// Give keyboards without a decimal key a direct way to enter one. These
// controls edit the same input, so pricing, undo and previews stay in sync.
const pad=document.createElement('div');
pad.className='decimalPad';pad.setAttribute('role','group');pad.setAttribute('aria-label','Measurement controls');
pad.innerHTML='<button type="button" data-change="-1" aria-label="Decrease by 0.1">− 0.1</button><button type="button" data-change="point" aria-label="Insert decimal point">Decimal <b>.</b></button><button type="button" data-change="1" aria-label="Increase by 0.1">+ 0.1</button><button type="button" data-change="done">Done</button>';
let current;
document.addEventListener('focusin',e=>{
 const el=e.target;
 if(!el.matches(selector))return;
 const row=el.closest('#planInputs,.weightExtras,.triple,#calibration .pair,.st-controls,.bb-measures,.zNumbers');
 if(!row)return;
 current=el;
 if(row.nextElementSibling!==pad)row.after(pad);
 pad.hidden=false
});
document.addEventListener('focusout',e=>{
 const el=e.target;
 if(el!==current&&!pad.contains(el))return;
 if(e.relatedTarget===current||pad.contains(e.relatedTarget))return;
 // Do not move the button the user is tapping between pointerdown and click.
 setTimeout(()=>{if(document.activeElement!==current&&!pad.contains(document.activeElement))pad.hidden=true},160)
});
// Cancelling a touch pointerdown can suppress click in WebKit. Handle the
// tap on touchend and cancel the synthetic click so it only changes once.
pad.addEventListener('mousedown',e=>e.preventDefault());
pad.addEventListener('touchend',e=>{
 const t=e.changedTouches[0];
 if(!t||e.touches.length||!e.cancelable)return;
 e.preventDefault();
 const button=e.target.closest('button');
 if(button&&button.contains(document.elementFromPoint(t.clientX,t.clientY)))edit(e)
},{passive:false});
pad.onclick=edit;
function edit(e){
 const k=e.target.closest('button')?.dataset.change,el=current;
 if(!k||!el?.isConnected||el.disabled)return;
 el.focus({preventScroll:true});
 if(k==='done'){
  if(!el.reportValidity())return;
  el.blur();pad.hidden=true;return
 }
 if(k==='point'){
  const a=el.selectionStart,b=el.selectionEnd;
  const remaining=el.value.slice(0,a)+el.value.slice(b);
  if(remaining.includes('.')){
   const dot=el.value.indexOf('.')+1;el.setSelectionRange(dot,el.value.length);return
  }
  el.setRangeText(a?'.':'0.',a,b,'end');
 }else{
  const n=read(el);
  if(!Number.isFinite(n)){el.reportValidity();return}
  const next=Number((n+Number(k)*.1).toFixed(3));
  if(next<Number(el.min)||next>Number(el.max)){el.reportValidity();return}
  el.value=String(next);
  el.setSelectionRange(el.value.length,el.value.length)
 }
 el.dispatchEvent(new Event('input',{bubbles:true}))
};
})();
