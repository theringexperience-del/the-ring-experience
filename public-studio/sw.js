// Versioned, offline guest app. Never cache query strings, fragments,
// form requests, rate checks or custom designs. Keep URLs on this site.
const release='tre-design-__REVISION__';
const paths=['/studio/','/studio/client','/studio/designer','/studio/editor.css','/studio/collection.json','/studio/icons/studio-192-v5.png','/studio/manifest.webmanifest',...['regular.woff','bold.woff','sans.woff','italic.woff','lagoon.webp','tide.webp','lotus.webp','blush.webp','sterling.webp'].map(name=>'/studio/luxe/'+name)];
const get=async path=>{
 const res=await fetch(path,{credentials:'omit',cache:'no-cache',redirect:'error'});
 if(!res.ok)throw Error('Incomplete studio snapshot');
 if(['/studio/','/studio/client','/studio/designer'].includes(path)){
  const body=await res.clone().text();
  if(!body.includes(path==='/studio/'?'data-studio-shell="8"':'data-scope="guest"'))throw Error('Unexpected document');
 }
 return res
};
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(release);
 await Promise.all(paths.map(async path=>cache.put(path,await get(path))));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('tre-design-')&&key!==release)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('message',e=>{
 if(e.data?.type==='PUBLIC_RING_KIT')e.ports[0]?.postMessage({ok:true});
});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
 if(!paths.includes(u.pathname))return;
 e.respondWith(fetch(e.request).catch(async()=>await (await caches.open(release)).match(u.pathname)||Response.error()))
});
