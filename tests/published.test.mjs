import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { onRequestGet } from '../functions/studio/published.js'
import { collectionModel } from '../public-studio/designer/collection-model.js'

const id = 'f140a600-de9e-433f-b89c-797bc008b631'
const model = { c:{ metal:'silver', karat:18, finish:'polished', profile:'round', width:2, thickness:1.5, diameter:18, bare:true, notes:'private' }, variant:0 }
const row = { id, date:'2026-09-01', title:'  Seabreeze  ', model, owner:'private' }
const safe = { id, date:row.date, title:'Seabreeze', model:collectionModel(model) }
const intake = 'https://example.test/api/integrations/website-requests'
const empty = { items:[], next:null }
const get = (query, send, url=intake, method='GET') => onRequestGet({
  request:new Request('https://shop.test/studio/published'+query, {method,headers:{ Cookie:'private', Authorization:'private' }}),
  env:{ STUDIO_WEBSITE_INTAKE_URL:url, get STUDIO_WEBSITE_INTAKE_TOKEN(){throw Error('Never use this value')} },
},send)

test('anonymous published collection strips metadata, rejects bad records and follows only decreasing numeric cursors', async () => {
  let called
  const response = await get('?before=45', async (url, options) => {
    called = {url,options}
    return Response.json({items:[row,{...row,id:'sample-05'},{...row,title:'<unsafe>'},{...row,model:{}}],next:18,owner:'private'})
  })
  assert.equal(called.url,'https://example.test/studio/collection?before=45')
  assert.equal(called.options.method,'GET')
  assert.equal(called.options.redirect,'manual')
  assert.equal(called.options.credentials,'omit')
  assert.deepEqual(called.options.headers,{Accept:'application/json'})
  assert.ok(safe.model)
  assert.deepEqual(await response.json(),{items:[safe],next:18})
  assert.equal(response.headers.get('cache-control'),'no-store')
  assert.deepEqual(await (await get('?before=18',async()=>Response.json({items:[],next:19}))).json(),empty)
})

test('legacy ring lookup requires a matching id and normalizes the public record', async () => {
  let target
  const result = await get('?id='+id,async url=>{target=url;return Response.json(row)})
  assert.equal(target,'https://example.test/studio/collection/'+id)
  assert.deepEqual(await result.json(),{items:[safe],next:null})
  assert.deepEqual(await (await get('?id='+id,async()=>Response.json({...row,id:crypto.randomUUID()}))).json(),empty)
})

test('invalid input and unconfigured destinations cannot produce any upstream request', async () => {
  let count=0
  const send=()=>{count++;throw Error('unexpected request')}
  for(const query of ['?id=..%2Fstaff','?id=essential-01','?before=0','?before=1&before=2','?path=other','?id='+id+'&before=2']){
    assert.equal((await get(query,send)).status,400)
  }
  assert.equal((await get('',send,intake,'POST')).status,405)
  for(const url of [null,'',intake+'?auth=1',intake+'#fake',intake.replace('https','http'),intake.replace('example','user:pass@example'),intake+'/admin']){
    assert.deepEqual(await (await get('',send,url)).json(),empty)
  }
  assert.equal(count,0)
})

test('missing data, redirects, exceptions and provider errors yield an empty overlay',async()=>{
  for(const send of [()=>Response.redirect('https://other.test'),()=>new Response('private'),()=>Response.json(row,{status:403}),()=>{throw Error('private')}]){
    assert.deepEqual(await (await get('',send)).json(),empty)
  }
})

test('editor resolves local rings without a request and older shared ids through the public relay',async()=>{
  const source=await readFile(new URL('../public-studio/designer/client.js',import.meta.url),'utf8')
  const calls=[]
  const window={ collectionModel, starterDesign:value=>value==='essential-01'?row:null }
  const location={search:'?id=essential-01'}
  runInNewContext(source,{window,location,URLSearchParams,fetch:async(url,opts)=>{calls.push([url,opts.credentials]);return Response.json({items:[safe]})}})
  const open=()=>window.openClientRing(()=>({gems:[]}),[])
  assert.equal((await open()).c.diameter,18)
  assert.equal(calls.length,0)
  location.search='?id='+id
  assert.equal((await open()).c.diameter,18)
  assert.deepEqual(calls,[['/studio/published?id='+id,'omit']])
})

test('showroom keeps 60 built-in designs offline or on failure and merges published pages without duplicates',async()=>{
  const { catalog } = await import('../public-studio/catalog.js')
  const source = await readFile(new URL('../public-studio/showroom/main.js',import.meta.url),'utf8')
  const start = source.indexOf(' const seen=new Set();',source.indexOf('function gallery()'))
  const load = source.slice(start,source.indexOf('\n}',start))
  assert.ok(start > 0)
  for(const mode of ['offline','failure','online']){
    const records=[], more={}, calls=[]
    const fetch = async (url, options) => {
      calls.push(url)
      assert.equal(options.credentials,'omit')
      if(url==='/studio/collection.json')return Response.json({items:catalog})
      if(mode==='failure')throw Error('no connection')
      return Response.json({items:[safe],next:url.includes('?')?null:13})
    }
    runInNewContext(load,{records,more,next:null,abort:new AbortController(),navigator:{onLine:mode!=='offline'},
      notice:{replaceChildren(){}},view:{isConnected:true},refresh(){},setTimeout,clearTimeout,fetch,collectionModel,AbortController})
    await new Promise(resolve=>setImmediate(resolve))
    assert.deepEqual(records.slice(0,60).map(item=>item.id),catalog.map(item=>item.id))
    assert.equal(records.length,mode==='online'?61:60)
    if(mode==='online'){
      assert.equal(records.at(-1).id,id)
      await more.onclick()
      assert.equal(calls.at(-1),'/studio/published?before=13')
      assert.equal(records.length,61)
      assert.equal(more.hidden,true)
    }else if(mode==='offline')assert.deepEqual(calls,['/studio/collection.json'])
  }
})
