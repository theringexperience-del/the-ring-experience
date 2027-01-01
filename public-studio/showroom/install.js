// Only the public showroom supplies the client manifest. Keep the browser
// gesture intact for native install prompts, and help Safari users manually.
export function installStudio(share,standalone,publicUrl){
 const actions=document.createElement('div'),button=document.createElement('button');
 actions.className='studioActions';
 button.id='downloadStudio';
 button.title='Download app';
 button.setAttribute('aria-label','Download app');
 button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg><span>Download app</span>';
 share.before(actions);
 actions.append(button,share);
 let deferred,installed=false,sheet;
 function downloadPrints(){
  if('serviceWorker' in navigator&&navigator.onLine)navigator.serviceWorker.ready
   .then(reg=>reg.active?.postMessage({type:'SAVE_PRINTS'})).catch(()=>{})
 }
 if(standalone.matches||navigator.standalone)downloadPrints();
 function update(){
  button.hidden=installed||standalone.matches||!!navigator.standalone;
  if(button.hidden)sheet?.close()
 }
 update();
 standalone.addEventListener('change',update);
 window.addEventListener('appinstalled',()=>{
  installed=true;deferred=null;update();downloadPrints()
 });
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();deferred=event
 });
 function guide(){
  if(button.hidden)return;
  if(!sheet){
   const ua=navigator.userAgent;
   const apple=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
   const steps=apple?[
    'Open this page in Safari.',
    'Tap Share in the Safari toolbar or the More menu.',
    'Choose Add to Home Screen. Turn on Open as Web App if shown, then tap Add.'
   ]:/Android/.test(ua)?[
    'Open this page in Chrome.',
    'Tap the three dots and choose Install and create shortcut or Add to Home screen.',
    'Choose Install or Add and confirm.'
   ]:[
    'In Chrome or Edge, click the install icon in the address bar or choose Install from the browser menu.',
    'In Safari on Mac, choose File → Add to Dock.'
   ];
   sheet=document.createElement('dialog');
   sheet.id='installStudio';
   sheet.setAttribute('aria-labelledby','installTitle');
   sheet.innerHTML=`<form method="dialog"><button aria-label="Close">×</button></form>
    <img src="/studio/icons/studio-192-v5.png" width="48" height="48" alt="">
    <h2 id="installTitle">Download app</h2>
    <p>Open Design Studio straight from your ${apple||/Android/.test(ua)?'Home Screen':'desktop'}.</p>
    <ol>${steps.map(step=>'<li>'+step+'</li>').join('')}</ol>
    <button type="button" id="copyInstallLink">Copy studio link</button>
    <input readonly aria-label="Design Studio link" hidden>`;
   const copy=sheet.querySelector('#copyInstallLink'),link=sheet.querySelector('input');
   copy.setAttribute('aria-live','polite');
   link.value=publicUrl;
   copy.onclick=async()=>{
    try{
     await navigator.clipboard.writeText(publicUrl);
     copy.textContent='Link copied'
    }catch{
     link.hidden=false;link.focus();link.select()
    }
   };
   sheet.onclose=()=>{copy.textContent='Copy studio link';link.hidden=true};
   document.body.append(sheet)
  }
  if(!sheet.open)sheet.showModal()
 }
 button.onclick=async()=>{
  if(button.disabled||button.hidden)return;
  const prompt=deferred;
  deferred=null;
  button.disabled=true;
  try{
   if(prompt){
    const result=await prompt.prompt()||await prompt.userChoice;
    if(result?.outcome==='accepted'){installed=true;update()}
    return
   }
   guide()
  }catch{
   guide()
  }finally{
   button.disabled=false
  }
 };
 return button
}
