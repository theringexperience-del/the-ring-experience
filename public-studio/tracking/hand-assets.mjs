// Only public model files go into Pages. No client photo or frame is uploaded.
// Pin both packages to verified bytes and keep them out of the initial HTML.
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const version='0.10.22-rc.20250304';
const bundle='https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-'+version+'.tgz';
const model='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
async function asset(url,hash){
 for(let k=0;k<3;k++){
  try{
   const res=await fetch(url,{signal:AbortSignal.timeout(30000)});
   if(!res.ok)throw Error('Status '+res.status);
   const bytes=Buffer.from(await res.arrayBuffer());
   if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Unexpected model contents');
   return bytes
  }catch(err){if(k===2)throw err}
 }
}
export async function handAssets(destination){
 const folder=path.join(destination,'ring-hand/v1');
 await fs.mkdir(folder,{recursive:true});
 const [tar,task]=await Promise.all([
  asset(bundle,'22394f64b4ad92d1e97a586ea08002d73735a390b726af40beac9bb3b0cc6563'),
  asset(model,'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1')
 ]);
 const extract=file=>execFileSync('tar',['-xzOf','-','package/'+file],{input:tar,maxBuffer:12000000});
 for(const stem of ['vision_wasm_internal','vision_wasm_nosimd_internal']){
  for(const ext of ['.js','.wasm'])await fs.writeFile(path.join(folder,stem+ext),extract('wasm/'+stem+ext));
 }
 await fs.writeFile(path.join(folder,'hand.task'),task);
 const source=await fs.readFile(fileURLToPath(new URL('hand-worker.js',import.meta.url)),'utf8');
 const library=extract('vision_bundle.mjs');
 await build({stdin:{contents:source,sourcefile:'hand-worker.js'},plugins:[{name:'local-vision',setup(b){
  b.onResolve({filter:/^vision-bundle$/},()=>({path:'vision',namespace:'ring'}));
  b.onLoad({filter:/.*/,namespace:'ring'},()=>({contents:library,loader:'js'}));
 }}],outfile:path.join(folder,'tracker.js'),platform:'browser',format:'iife',minify:true,bundle:true,target:'es2022'});
 await fs.writeFile(path.join(folder,'NOTICE.txt'),'MediaPipe Tasks Vision '+version+' and Hand Landmarker. Google LLC. Apache License, Version 2.0.\nhttps://github.com/google-ai-edge/mediapipe\n'+model+'\n');
 await fs.copyFile(new URL('LICENSE.txt',import.meta.url),path.join(folder,'LICENSE.txt'));
}
