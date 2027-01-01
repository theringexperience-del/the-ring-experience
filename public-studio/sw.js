// Versioned, offline guest app. Never cache query strings, fragments,
// form requests, rate checks or custom designs. Keep URLs on this site.
const release='tre-design-__REVISION__';
const paths=['/studio/','/studio/client','/studio/designer','/studio/editor.css','/studio/collection.json','/studio/icons/studio-192-v5.png','/studio/manifest.webmanifest'];
const art=new Set(/* printed images */);
async function printedImage(path){
 const cache=await caches.open(release),saved=await cache.match(path);
 if(saved)return saved;
 const r=await fetch(path,{credentials:'omit',redirect:'error'});
 if(r.ok&&r.headers.get('Content-Type')?.startsWith('image/webp'))await cache.put(path,r.clone()).catch(()=>{});
 return r
}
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
// Ordinary visitors only download sheets as they browse them. Preload the
// complete gallery for an installed app without blocking shell installation.
self.addEventListener('message',e=>{
 if(e.data?.type==='PUBLIC_RING_KIT')e.ports[0]?.postMessage({ok:true});
 if(e.data?.type==='SAVE_PRINTS')e.waitUntil((async()=>{
  const queue=[...art];
  const save=async()=>{while(queue.length)await printedImage(queue.shift()).catch(()=>{})};
  await Promise.all([save(),save(),save()])
 })())
});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
 if(!u.search&&art.has(u.pathname)){e.respondWith(printedImage(u.pathname));return}
 if(!paths.includes(u.pathname))return;
 e.respondWith(fetch(e.request).catch(async()=>await (await caches.open(release)).match(u.pathname)||Response.error()))
});
