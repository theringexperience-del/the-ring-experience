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
