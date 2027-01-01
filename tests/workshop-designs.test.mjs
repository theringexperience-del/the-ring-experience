import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { availabilityForDate, bookingLink, clearStudioNotes, designReference, readStudioNotes, studioModel, workshopSelection } from '../src/utils/workshopDesigns.js'

const catalog = JSON.parse(await readFile(new URL('../src/content/studio-catalog.json', import.meta.url)))
const packages = [
  { key:'essential', name:'The Essential' },
  { key:'signature', name:'Signature Gem Discovery' },
  { key:'ceremony', name:'The Ceremony' },
]

test('every package has 20 distinct ring renders and routes to the same model and booking', async () => {
  assert.equal(new Set(catalog.map(item => item.id)).size, 60)
  for (const pkg of packages) {
    const designs = catalog.filter(item => item.package === pkg.key)
    assert.equal(designs.length, 20)
    for (const item of designs) {
      assert.equal(item.image, '/studio/designs/' + item.id + '.webp')
      const file = await readFile(new URL('../public' + item.image, import.meta.url))
      assert.equal(file.toString('ascii', 8, 12), 'WEBP')
      assert.ok(item.grams > 0 && item.name && item.description)
      const link = bookingLink(pkg, item, 2)
      assert.equal(link.path, '/bookexperience/')
      assert.deepEqual(link.query, { package:pkg.name, design:item.id, makers:'2' })
      assert.deepEqual(workshopSelection(link.query, packages, catalog), { pkg, design:item, makers:'2' })
      assert.equal(studioModel(item), '/studio/client?id=' + item.id)
      assert.ok(designReference(item).includes('https://www.theringexperience.lk' + studioModel(item)))
    }
  }
})

test('booking accepts the studio reference, rejects hidden or unknown designs and ignores arbitrary parameters', () => {
  const design = catalog[0]
  const pkg = packages.find(p => p.key === design.package)
  assert.equal(workshopSelection({ design:design.id }, packages, catalog).pkg, pkg)
  assert.equal(workshopSelection({ design:design.id }, packages.filter(p => p !== pkg), catalog).design, null)
  const query = { package:pkg.name, design:'https://fake.example', makers:'-5' }
  assert.deepEqual(workshopSelection(query, packages, catalog), { pkg, design:null, makers:'1' })
  assert.equal(designReference(null), '')
})

test('studio notes are bounded, expire after 20 minutes and can be removed', t => {
  let stored = ''
  globalThis.sessionStorage = {
    getItem(key) { assert.equal(key, 'tre.studio.quote.v1'); return stored },
    removeItem() { stored = '' },
  }
  t.after(() => { delete globalThis.sessionStorage })
  const now = Date.now()
  stored = JSON.stringify({ createdAt:now, summary:'a'.repeat(4100) })
  assert.equal(readStudioNotes(now).length, 4000)
  assert.equal(readStudioNotes(now + 1200000), '')
  assert.equal(readStudioNotes(now - 1), '')
  clearStudioNotes()
  assert.equal(readStudioNotes(now), '')
})

test('a calendar response only describes the requested date and never promises a booking', () => {
  const date = '2027-08-12'
  const response = status => ({ days:[{ date, status }] })
  assert.match(availabilityForDate(response('full'), date), /full/)
  assert.match(availabilityForDate(response('available'), date), /confirm/)
  for (const data of [undefined, {}, response('enquire'), response('reserved'), { days:[{ date:'2027-08-10',status:'available' }] }]) {
    assert.equal(availabilityForDate(data, date), 'We’ll confirm your date.')
  }
})
