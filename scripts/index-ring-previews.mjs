// Run after replacing workshop preview images. Requires sharp locally only.
// Production can safely ignore outdated entries without a native dependency.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import sharp from 'sharp'
import {catalog} from '../public-studio/catalog.js'
const folder='public-studio/designer/'
const window={}
runInNewContext(readFileSync(folder+'preview-match.js','utf8'),{window})
const previews=catalog.map(item=>[item.id,'','designs/'+item.id+'.webp'])
for(const [name,n,metal] of [['lagoon',1,'yellow'],['sterling',1,'silver'],['blush',1,'rose'],['tide',2,'silver'],['lotus',3,'rose']])
 previews.push(['sample-'+n,metal,'luxe/'+name+'.webp'])
const index=[]
for(const [id,metal,path] of previews){
 const file=readFileSync('public/studio/'+path)
 const hash=createHash('sha256').update(file).digest('base64')
 const {data,info:{width:w,height:h}}=await sharp(file).resize(288,288,{fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const descriptor=window.PreviewMatch.describe({data,w,h})
 if(!descriptor)throw Error('Cannot describe '+path)
 index.push([id,metal,path,hash,Buffer.from(descriptor).toString('base64')])
}
writeFileSync(folder+'preview-index.json',JSON.stringify(index,null,1)+'\n')
