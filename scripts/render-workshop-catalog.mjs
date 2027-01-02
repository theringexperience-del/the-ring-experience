// Run after build-workshop-catalog.mjs with local Playwright and Chromium available.
// Pass a list of design IDs to update only those thumbnails.
import {previewPose} from '../public-studio/designer/preview-pose.js'
import { catalog } from '../public-studio/catalog.js'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const root = fileURLToPath(new URL('../', import.meta.url))
const output = resolve(root, 'public/studio/designs')
const ids = new Set(process.argv.slice(2))
const designs = catalog.filter(d => !ids.size || ids.has(d.id))
if (ids.size) assert.equal(designs.length, ids.size, 'Unknown design ID')
await mkdir(output, { recursive: true })
const browser = process.env.BROWSER_FACTORY
  ? await (await import(pathToFileURL(resolve(process.env.BROWSER_FACTORY)))).default()
  : await (await import('playwright')).chromium.launch({ headless: true })

try {
  const page = await browser.newPage()
  await page.setContent('<!doctype html><canvas width="1440" height="1080"></canvas><canvas width="720" height="540"></canvas>')
  for (const file of ['facets', 'render']) await page.addScriptTag({ path: resolve(root, 'public-studio/designer', file + '.js') })
  let bytes = 0
  for (const { id, model } of designs) {
    const data = await page.evaluate(({ model: { c, variant }, id, pose }) => {
      const [scene, tile] = document.querySelectorAll('canvas')
      const index = Number(id.slice(-2)) - 1
      const light = { mode: 'boutique', angle: -0.12 + 0.07 * (index % 5) }
      const {az:yaw,elev:pitch,roll:tilt} = pose
      const result = window.drawRing(scene, c, variant, { az: yaw, elev: pitch, roll: tilt, light, quick: false, zoom: 0.93 })
      if (result.clipped) throw Error('Ring extends beyond the image')
      const ctx = tile.getContext('2d')
      const { width: w, height: h } = tile
      const background = ctx.createRadialGradient(w * 0.32, h * 0.22, 0, w * 0.36, h * 0.35, w * 0.79)
      background.addColorStop(0, '#fffdf8')
      background.addColorStop(0.55, '#f5efe6')
      background.addColorStop(1, '#e1d6c8')
      ctx.fillStyle = background
      ctx.fillRect(0, 0, w, h)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(scene, 0, 0, w, h)
      return tile.toDataURL('image/webp', 0.88)
    }, { model, id, pose:previewPose(id,model.c.bare) })
    assert.ok(data.startsWith('data:image/webp;base64,'))
    const webp = Buffer.from(data.split(',')[1], 'base64')
    await writeFile(resolve(output, id + '.webp'), webp)
    bytes += webp.length
    console.log(id, webp.length)
  }
  console.log('Rendered', designs.length, 'designs,', bytes, 'bytes')
  if (process.env.CONTACT_SHEET) {
    const tiles = await Promise.all(catalog.map(async ({ id }) => [id, (await readFile(resolve(output, id + '.webp'))).toString('base64')]))
    const sheet = await page.evaluate(async tiles => {
      const panel = document.createElement('canvas')
      panel.width = 1200
      panel.height = 12 * 200
      const ctx = panel.getContext('2d')
      ctx.fillStyle = '#fefcf8'
      ctx.fillRect(0, 0, panel.width, panel.height)
      ctx.fillStyle = '#5c4438'
      ctx.font = '14px sans-serif'
      for (const [i, [id, src]] of tiles.entries()) {
        const img = new Image()
        img.src = 'data:image/webp;base64,' + src
        await img.decode()
        if (img.width !== 720 || img.height !== 540) throw Error(id + ' size')
        const x = (i % 5) * 240, y = Math.floor(i / 5) * 200
        ctx.drawImage(img, x + 2, y, 236, 177)
        ctx.fillText(id, x + 12, y + 193)
      }
      return panel.toDataURL('image/png')
    }, tiles)
    await writeFile(process.env.CONTACT_SHEET, Buffer.from(sheet.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
}
