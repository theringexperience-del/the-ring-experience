import {test} from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../public-studio/catalog.js'
import {jewelleryShelf, boxSnapshot} from '../public-studio/designer/pass.js'
import {hashFor, pair} from '../public-studio/showroom/sets.js'
import {defaultPiece} from '../public-studio/showroom/piece-model.js'
import {boxCode, boxFromCode, portableBox, readBox} from '../public-studio/showroom/box-transfer.js'

const lotus=defaultPiece('pendant','lotus')
const pieces=[hashFor(lotus),hashFor(pair(lotus))]
function memory(){
 const map=new Map()
 return {getItem:key=>map.get(key)??null,setItem:(key,val)=>map.set(key,val),removeItem:key=>map.delete(key)}
}
function box(){
 globalThis.sessionStorage=memory()
 globalThis.localStorage=memory()
 return jewelleryShelf()
}

test('Only opted-in boxes survive tab expiry and only the public shelf can keep one',()=>{
 const shelf=box(),other=jewelleryShelf('separate:')
 shelf.write([catalog[0]],pieces)
 assert.equal(shelf.kept(),false)
 assert.deepEqual(shelf.readAll().pieces,pieces)
 assert.equal(other.read().length,0)
 assert.throws(()=>other.write([catalog[0]],[],true))
 shelf.write(shelf.read(),pieces,true)
 shelf.clear()
 globalThis.sessionStorage=memory()
 assert.equal(jewelleryShelf().read().length,1)
 assert.equal(other.read().length,0)
 shelf.add([catalog[0],catalog[21]])
 assert.deepEqual(shelf.readAll().pieces,pieces)
 assert.equal(shelf.read().length,2)
 shelf.forget()
 assert.deepEqual(jewelleryShelf().readAll(),{rows:[],pieces:[],persistent:false})
})

test('A shared tablet drops the temporary box after 45 minutes',t=>{
 const shelf=box()
 let now=Date.now()
 t.mock.method(Date,'now',()=>now)
 shelf.write([catalog[0]],pieces)
 now+=45*60000+1
 assert.deepEqual(shelf.readAll(),{rows:[],pieces:[],persistent:false})
})

test('Transfer keeps designs and engraving, never includes photos, customer IDs, quotes or history',async()=>{
 const ring=structuredClone(catalog[21])
 ring.model.c.engraving={text:'A + B',style:'serif',seed:12,mark:''}
 ring.customerId='private-id'
 ring.model.c.reference='private-image'
 ring.model.c.price='private-price'
 ring.history=['private-draft']
 const data=portableBox([ring],pieces)
 const file=JSON.stringify(data)
 assert.doesNotMatch(file,/private-/)
 assert.equal(data.rings[0].model.c.engraving.text,'A + B')
 assert.deepEqual(readBox(file),data)
 assert.deepEqual(await boxFromCode(await boxCode(data)),data)
 assert.equal(boxSnapshot({...ring,title:'<img>'}).title,'My ring')
})

test('Invalid, oversized and unrelated backup files do not enter the box',async()=>{
 for(const text of ['{}','null','[]','x'.repeat(2000001)])assert.throws(()=>readBox(text))
 assert.throws(()=>portableBox(Array(49).fill(catalog[0]),[]))
 assert.throws(()=>portableBox([],['piece=unknown']))
 assert.throws(()=>portableBox([],[]))
 await assert.rejects(boxFromCode('j!'))
 await assert.rejects(boxFromCode('z'+'x'.repeat(5801)))
})
