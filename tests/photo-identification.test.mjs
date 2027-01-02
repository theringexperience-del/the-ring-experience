import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {catalog} from '../public-studio/catalog.js'
import {samples} from '../public-studio/showroom/samples.js'
import {previewPose} from '../public-studio/designer/preview-pose.js'

const file=path=>readFileSync(new URL('../public-studio/designer/'+path,import.meta.url),'utf8')
const table=JSON.parse(file('preview-index.json')).map(([key,metal,path,hash,record])=>[key,metal,record])
const window={starterDesign:id=>[...catalog,...samples].find(item=>item.id===id)}
const ctx={window,atob,previewPose,structuredClone}
runInNewContext(file('preview-match.js').replace('/* preview-index */[]',JSON.stringify(table)),ctx)
for(const script of ['photo','outline-accents','outline-segment','outline-model','reference-focus'])runInNewContext(file(script+'.js'),ctx)
test('All 60 package previews and five showroom views map to their original, editable model',()=>{
 assert.equal(table.length,65)
 for(const [id,metal,raw] of table){
  const bytes=Uint8Array.from(Buffer.from(raw,'base64'))
  const item=window.PreviewMatch.match(bytes)
  assert.equal(item.id,id)
  assert.equal(item.model.c.metal,metal||window.starterDesign(id).model.c.metal)
  assert.deepEqual(item.model.c.gems,window.starterDesign(id).model.c.gems)
  assert.notEqual(item.model,window.starterDesign(id).model)
  assert.ok(Number.isFinite(item.pose.elev))
 }
})
test('A blank image, unrelated pixels and a very different gem colour cannot select a starter',()=>{
 const {match,describe}=window.PreviewMatch
 assert.equal(describe({w:128,h:128,data:new Uint8Array(128*128*4).fill(255)}),undefined)
 assert.equal(match(new Uint8Array(564).fill(145)),undefined)
 const changed=Uint8Array.from(Buffer.from(table[37][2],'base64'))
 changed[2]=254
 assert.equal(match(changed),undefined)
})
function sample(w,h){
 const n=w*h
 return {w,h,n,hue:new Float32Array(n),luma:new Float32Array(n).fill(242),chroma:new Uint8Array(n),data:new Uint8Array(n*4).fill(255),diff:new Float32Array(n),noise:0}
}
test('Shoulder alignment recovers rotation without a filename, EXIF or a specific stone',()=>{
 for(const angle of [-1.25,-.57,.12,.59,1.15]){
  const s=sample(250,250)
  for(let i=0;i<s.n;i++){
   const x=i%250-125,y=Math.floor(i/250)-125
   const u=x*Math.cos(angle)+y*Math.sin(angle),v=-x*Math.sin(angle)+y*Math.cos(angle)
   if(Math.abs(Math.hypot(u/92,v/32)-1)<.12){s.hue[i]=39;s.chroma[i]=135;s.luma[i]=154}
  }
  const fit=window.ReferenceFocus.shoulders(s)
  assert.ok(fit&&Math.abs(fit.angle-angle)<.038)
  assert.ok(Math.abs(fit.x-125)<3&&Math.abs(fit.y-125)<3)
 }
 assert.equal(window.ReferenceFocus.shoulders(sample(128,128)),undefined)
})
test('Tap to trace measures the coloured face within a crop and ignores the blank area',()=>{
 const s=sample(320,240)
 for(let i=0;i<s.n;i++){
  const x=i%320-160,y=Math.floor(i/320)-120
  if(Math.hypot(x/27,y/44)>1)continue
  s.hue[i]=220;s.luma[i]=76;s.chroma[i]=142;s.diff[i]=160
  s.data.set([25,56,167,255],i*4)
 }
 window.PhotoRegions.pixelsFrom=()=>s
 const crop={x:.08,y:.2,w:.68,h:.48}
 const face=window.ReferenceFocus.pickStone({},crop,.42,.44)
 assert.ok(face&&Math.abs(face.cx-.42)<.01&&Math.abs(face.cy-.44)<.01)
 assert.equal(face.shape,'oval')
 assert.ok(Math.abs(face.faceRatio-44/27)<.08)
 assert.equal(window.ReferenceFocus.pickStone({},crop,.12,.26),undefined)
})
