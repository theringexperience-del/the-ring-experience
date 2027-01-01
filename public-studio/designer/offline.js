(()=>{
 /* sample-source */
 window.starterDesign=id=>samples.find(item=>item.id===id);

 const status=()=>{
  document.body.classList.toggle('edOffline',!navigator.onLine);
  const el=$('edNetwork');
  if(el)el.textContent=navigator.onLine?'':'Offline · Save an editable ring file before leaving this tab.'
 };
 addEventListener('online',status);addEventListener('offline',status);
 addEventListener('load',()=>{
  status();
  if(deskRole||!('serviceWorker' in navigator)||!navigator.onLine)return;
  navigator.serviceWorker.register('/studio/sw.js',{scope:'/studio/'}).then(()=>navigator.serviceWorker.ready).then(reg=>{
   const channel=new MessageChannel();
   channel.port1.onmessage=e=>{
    if(e.data?.ok)document.body.dataset.offlineKit='ready';
    channel.port1.close()
   };
   reg.active?.postMessage({type:'PUBLIC_RING_KIT'},[channel.port2])
  }).catch(()=>{})
 })
})();
