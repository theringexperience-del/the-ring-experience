// Rebuild with a checkout of the Design Studio engine. STUDIO_ROOT can point to any local checkout.
import { designs } from './workshop-designs.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const root = fileURLToPath(new URL('../', import.meta.url))
const engine = resolve(process.env.STUDIO_ROOT || resolve(root, 'public-studio'))
const load = id => import(pathToFileURL(resolve(engine, id + '.js')))
globalThis.window = globalThis
const { collectionModel } = await load('designer/collection-model')
const { encodePass, decodePass } = await load('designer/pass')
const { alloyPlan } = await load('lib/gold-alloys')
window.alloyPlan = alloyPlan
for (const file of ['facets', 'render', 'silver-plan', 'setting-volume', 'ring-metal']) await load('designer/' + file)
const limits = { essential: 3, signature: 5, ceremony: 8 }
const cards = [], catalog = [], failures = []
assert.equal(new Set(designs.map(d => d.id)).size, 60)
assert.equal(new Set(designs.map(d => d.title)).size, 60)
assert.equal(new Set(designs.map(d => JSON.stringify(d.model))).size, 60)
for (const pkg of Object.keys(limits)) assert.equal(designs.filter(d => d.package === pkg).length, 20)
for (const item of designs) {
  const { id, title, package: pkg, description, stone, extra } = item
  const model = collectionModel(item.model)
  assert.ok(model, id)
  const { c, variant } = model
  assert.equal(c.metal, 'silver')
  if (pkg === 'essential') assert.equal(c.gems.length, 0)
  if (pkg === 'signature') assert.equal(c.gems.length, 1)
  if (c.gems.length > 1) assert.ok(extra.includes('quote'))
  const pass = await decodePass(await encodePass({ rings: [model], active: 0 }))
  assert.deepEqual(pass.rings[0], model, id)
  const plan = window.ringMetal(c, variant)
  assert.ok(plan.ok, id + ': ' + plan.reason)
  const grams = +plan.total.toFixed(2)
  const warnings = window.seatConcerns(c, variant)
  if (plan.total > limits[pkg]) warnings.push('Above package weight')
  if (warnings.length) failures.push(id + ' (' + grams + ' g) ' + warnings.join(' '))
  if (process.argv.includes('--details')) console.log(id, grams, 'g', title, ...warnings)
  cards.push({ id, package: pkg, name: title, description, image: '/studio/designs/' + id + '.webp', grams, stone, extra })
  catalog.push({ id, title, package: pkg, model })
}
assert.deepEqual(failures, [])
await mkdir(resolve(root, 'public-studio'), { recursive: true })
await writeFile(resolve(root, 'src/content/studio-catalog.json'), JSON.stringify(cards, null, 2) + '\n')
await writeFile(resolve(root, 'public-studio/catalog.js'), '// Generated from the original workshop designs. Measurements in millimetres.\nexport const catalog = [\n' +
  catalog.map(item => '  ' + JSON.stringify(item)).join(',\n') + '\n]\n')
console.log('Validated', catalog.length, 'editable designs')
