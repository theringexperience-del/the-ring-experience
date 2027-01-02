// A transferable design, never a staff job. Encoded locally for URL fragments.
// The same allowlist is used before encoding, importing or attaching a design.
import {collectionModel} from './collection-model.js';
const passLimit=350000;
const plainText=(s,n)=>typeof s==='string' && [...s].length<=n && !/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(s);
export function cleanPass(input){
 const invalid=()=>{throw new Error('This ring file is invalid or incomplete.')};
 if(!input||!Array.isArray(input.rings)||![1,2].includes(input.rings.length))invalid();
 const rings=input.rings.map(source=>{
  const model=collectionModel(source);
  if(!model)invalid();
  const c=model.c,{engraving:e,assay,allowance}=source.c;
  if(e!=null){
   if(!plainText(e.text,36)||!['script','serif','sans'].includes(e.style)||!['','fingerprint'].includes(e.mark)||
      !Number.isInteger(e.seed)||e.seed<1||e.seed>9999)invalid();
   c.engraving={text:e.text,style:e.style,mark:e.mark,seed:e.seed}
  }
  if(Number.isFinite(allowance)&&allowance>=0&&allowance<=100)c.allowance=allowance;
  if([999,999.9,1000].includes(assay))c.assay=assay;
  c.gems.forEach((g,i)=>{
   const {name,beforeRound}=source.c.gems[i];
   if(g.shape==='round'&&beforeRound&&Number.isFinite(beforeRound.width)&&Number.isFinite(beforeRound.length)&&
      beforeRound.width>=1&&beforeRound.width<=beforeRound.length&&beforeRound.length<=(i?8:18))
    g.beforeRound={length:beforeRound.length,width:beforeRound.width};
   if(name&&plainText(name,40))g.name=name
  });
  if(source.package==='ceremony'||source.package==='signature')model.package=source.package;
  return model
 });
 return {rings,active:rings.length===2&&input.active===1?1:0}
}
async function passTransform(bytes,stream){
 const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader(),chunks=[];
 let size=0;
 try{
  while(true){
   const {value,done}=await reader.read();
   if(done)break;
   if((size+=value.length)>passLimit)throw Error('Design is too large.');
   chunks.push(value)
  }
 }finally{await reader.cancel().catch(()=>{})}
 const out=new Uint8Array(size);
 let cursor=0;
 for(const part of chunks){out.set(part,cursor);cursor+=part.length}
 return out
}
export async function encodePass(input){
 const data=new TextEncoder().encode(JSON.stringify(cleanPass(input)));
 if(data.length>passLimit)throw Error('Design is too large.');
 const zip=typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
 const bytes=zip?await passTransform(data,new CompressionStream('deflate')):data;
 let str='';
 for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return (zip?'z2.':'j2.')+btoa(str).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export async function decodePass(token){
 if(typeof token!=='string'||token.length>470000||!/^([zj])2\.[A-Za-z0-9_-]+$/.test(token))throw Error('Invalid ring link.');
 const raw=atob(token.slice(3).replaceAll('-','+').replaceAll('_','/'));
 const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
 if(bytes.length>passLimit)throw Error('Design is too large.');
 const decoded=token[0]==='z'?await passTransform(bytes,new DecompressionStream('deflate')):bytes;
 return cleanPass(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decoded)))
}

// Rebuild each saved item from the portable allowlist.
// no reference files, images, customer IDs, prices, editor history or job data.
// Separate client storage from each signed-in workspace on a shared tablet.
export function boxSnapshot(item){
 const pkg=item.package||item.model?.package;
 const model=cleanPass({rings:[{...item.model,package:pkg}]}).rings[0];
 const id=typeof item.id==='string'&&/^[a-z\d_-]{1,80}$/i.test(item.id)?item.id:'';
 const title=plainText(item.title,72)&&item.title.trim()||'My ring';
 const market=!model.c.bare&&/^GL-[A-F0-9]{12}$/.test(item.market)?item.market:'';
 return {id,title,model,market}
}
export function jewelleryShelf(prefix=''){
 const key=(prefix||'studio-pending:design:guest:')+'jewellery-box.v1';
 const device='tre.public.jewellery-box.v2',lifetime=45*60000;
 const signature=row=>JSON.stringify([row.model,row.market]);
 function kept(){
  try{return !prefix&&localStorage.getItem(device)!=null}catch{return false}
 }
 // Session expiry must never delete an explicitly retained box.
 function clear(){try{sessionStorage.removeItem(key)}catch{}}
 function readAll(){
  const persistent=kept();
  const empty={rows:[],pieces:[],persistent};
  try{
   const d=JSON.parse(persistent?localStorage.getItem(device):sessionStorage.getItem(key));
   if(!d)return empty;
   if(!persistent&&!(d.until>Date.now()&&d.until<=Date.now()+lifetime)){clear();return empty}
   if(!Array.isArray(d.rows))return empty;
   const rows=[];
   for(const row of d.rows.slice(0,48)){
    try{rows.push(boxSnapshot(row))}catch{}
   }
   const pieces=Array.isArray(d.pieces)?d.pieces.slice(0,32).filter(s=>typeof s==='string'&&/^(?:piece|set)=[A-Za-z0-9.~-]{1,255}$/.test(s)):[];
   return {rows,pieces,persistent}
  }catch{return empty}
 }
 function read(){return readAll().rows}
 function write(rows,pieces=readAll().pieces,persist=kept()){
  if(rows.length>48||pieces.length>32)throw Error('Jewellery Box full. Remove a design before saving another.');
  if(persist&&prefix)throw Error('Use a personal device to keep this box.');
  if(!persist&&!rows.length&&!pieces.length){clear();return}
  const content=JSON.stringify({rows:rows.map(boxSnapshot),pieces,...(persist?{}:{until:Date.now()+lifetime})});
  if(content.length>1500000)throw Error('Jewellery Box full. Save a copy before removing a design.');
  try{
   if(persist){localStorage.setItem(device,content);clear()}
   else sessionStorage.setItem(key,content)
  }catch{throw Error('This browser could not save your designs. Download a copy from Saved.')}
 }
 function forget(){
  if(prefix)return;
  try{localStorage.removeItem(device);clear()}catch{throw Error('Clear this site’s data in browser settings to remove your saved box.')}
 }
 function add(items){
  const rows=read();
  for(const item of items.slice().reverse()){
   const row=boxSnapshot(item);
   const previous=rows.findIndex(other=>signature(other)===signature(row));
   if(previous>=0)rows.splice(previous,1);
   rows.unshift(row)
  }
  write(rows);return rows
 }
 return {read,readAll,write,add,signature,clear,kept,forget,device}
}
