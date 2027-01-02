// Snapshot only. Never include draft history, reference photos, contact data or fees.
import {boxSnapshot} from '../designer/pass.js'
import {resolvePiece,hashFor} from './sets.js'

const limit=2_000_000
const issue=()=>new Error('Choose a valid Jewellery Box file or link.')
export function pieceFromKey(value){
 const p=resolvePiece(value)?.item
 return p && hashFor(p)===value ? p : null
}
export function portableBox(rows, pieces){
 if(!Array.isArray(rows)||rows.length>48||!Array.isArray(pieces)||pieces.length>32||
  (!rows.length&&!pieces.length)||pieces.some(key=>!pieceFromKey(key)))throw issue()
 const data={kind:'tre-jewellery-box',version:1,rings:rows.map(boxSnapshot),pieces:[...new Set(pieces)]}
 if(new Blob([JSON.stringify(data)]).size>limit)throw Error('Save a smaller selection first.')
 return data
}
export function readBox(text){
 if(typeof text!=='string'||text.length>limit)throw issue()
 try{
  const d=JSON.parse(text)
  if(d.kind==='tre-jewellery-box'&&d.version===1)return portableBox(d.rings,d.pieces)
 }catch{}
 throw issue()
}
export async function boxCode(data){
 const raw=JSON.stringify(portableBox(data.rings,data.pieces))
 const zip=typeof CompressionStream==='function'&&typeof DecompressionStream==='function'
 const stream=new Blob([raw]).stream()
 const encoded=zip?stream.pipeThrough(new CompressionStream('deflate')):stream
 const bytes=new Uint8Array(await new Response(encoded).arrayBuffer())
 if(bytes.length>4350)return ''
 return (zip?'z':'j')+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export async function boxFromCode(token){
 if(typeof token!=='string'||token.length>5801||!/^([zj])[A-Za-z0-9_-]+$/.test(token))throw issue()
 const raw=atob(token.slice(1).replaceAll('-','+').replaceAll('_','/'))
 const stream=new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))]).stream()
 if(token[0]==='z'&&typeof DecompressionStream!=='function')throw Error('Open this link in a newer browser, or use a Jewellery Box file.')
 const reader=(token[0]==='z'?stream.pipeThrough(new DecompressionStream('deflate')):stream).getReader()
 let size=0
 const parts=[]
 try{
  for(;;){
   const {value,done}=await reader.read()
   if(done)break
   if((size+=value.length)>limit)throw issue()
   parts.push(value)
  }
 }finally{await reader.cancel().catch(()=>{})}
 return readBox(await new Blob(parts).text())
}
