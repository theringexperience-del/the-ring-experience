import { cleanPass } from '../../public-studio/designer/pass.js'
import models from '../content/studio-catalog.json' with { type: 'json' }
import { printRings } from '../../public-studio/showroom/print-rings.js'
export { printStyle } from '../../public-studio/showroom/print-rings.js'

// A sheet reference retains its printed code. Only measured 3D designs have
// an editor model and a calculated silver estimate.
export const catalog = [...printRings, ...models]
export const isPrint = item => Number.isInteger(item.stones)

// Look up public identifiers in the catalogue. Never put arbitrary query
// text in a lead, a link or a studio preview.
export function workshopSelection(query, packages, catalog) {
  const id = typeof query.design === 'string' ? query.design.trim().toLowerCase() : ''
  const design = catalog.find(item => item.id.toLowerCase() === id)
  const pkg = packages.find(item => design && item.key === design.package)
    || packages.find(item => item.name === query.package || workshopName(item) === query.package || item.key === query.tier)
  return {
    pkg,
    design: design && pkg?.key === design.package ? design : null,
    makers: ['1', '2', '3'].includes(query.makers) ? query.makers : '1',
  }
}

export function studioModel(item) {
  if (isPrint(item)) return '/studio/#print-' + encodeURIComponent(item.id)
  return '/studio/client?id=' + encodeURIComponent(item.id)
}

export function designReference(item) {
  return item ? `Ring design: ${item.name} (${item.id})\nhttps://www.theringexperience.lk${studioModel(item)}` : ''
}

export function bookingLink(pkg, design, makers = 1) {
  const query = { package: pkg.name }
  if (design && design.package === pkg.key) query.design = design.id
  if (makers > 1) query.makers = String(makers)
  return { path: '/bookexperience/', query }
}

export function workshopName(pkg) {
  return ({ essential: 'Essential', signature: 'Signature', ceremony: 'Ceremony' })[pkg.key] || pkg.name
}

export function duration(pkg) {
  return pkg.duration?.replace(/^Approximately\s*/i, '') || 'Ask us'
}

const quoteKey = 'tre.studio.quote.v1'
export function readStudioNotes(now = Date.now()) {
  try {
    const data = JSON.parse(sessionStorage.getItem(quoteKey))
    const age = now - data?.createdAt
    if (typeof data?.summary === 'string' && Number.isFinite(data.createdAt) && age >= 0 && age < 20 * 60 * 1000) {
      return data.summary.trim().slice(0, 4000)
    }
  } catch { /* The form also works without browser storage. */ }
  return ''
}

// Read only a recent, explicit handoff in the current tab. Strip any
// unrecognised fields a browser extension or an old editor may have added.
export function readStudioDesign(now = Date.now()) {
  try {
    const data = JSON.parse(sessionStorage.getItem(quoteKey))
    if (!Number.isFinite(data.createdAt) || now < data.createdAt || now - data.createdAt >= 1200000) return null
    const design = cleanPass(data.design)
    return new TextEncoder().encode(JSON.stringify(design)).length <= 350000 ? design : null
  } catch { return null }
}

export function readStudioStones(now = Date.now()) {
  try {
    const design = readStudioDesign(now)
    const { marketCodes } = JSON.parse(sessionStorage.getItem(quoteKey))
    if (!design || !Array.isArray(marketCodes)) return ''
    return design.rings.map(({ c }, i) => {
      const code = marketCodes[i]
      return !c.bare && typeof code === 'string' && /^GL-[A-F0-9]{12}$/.test(code)
        ? (design.rings.length === 2 ? (i ? 'Ring B · ' : 'Ring A · ') : '') + code
        : ''
    }).filter(Boolean).join(', ')
  } catch { return '' }
}

export function clearStudioNotes() {
  try { sessionStorage.removeItem(quoteKey) } catch { /* Storage unavailable. */ }
}

export function availabilityForDate(data, date) {
  const status = Array.isArray(data?.days) ? data.days.find(day => day?.date === date)?.status : ''
  if (status === 'available') return 'Space is showing. We’ll confirm a time and group size with you.'
  if (status === 'full') return 'This date looks full. Try another day or ask us about alternatives.'
  return 'We’ll confirm your date.'
}
