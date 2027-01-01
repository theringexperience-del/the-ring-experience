// Look up public identifiers in the catalogue. Never put arbitrary query
// text in a lead, a link or a studio preview.
export function workshopSelection(query, packages, catalog) {
  const design = catalog.find(item => item.id === query.design)
  const pkg = packages.find(item => design && item.key === design.package)
    || packages.find(item => item.name === query.package || workshopName(item) === query.package || item.key === query.tier)
  return {
    pkg,
    design: design && pkg?.key === design.package ? design : null,
    makers: ['1', '2', '3'].includes(query.makers) ? query.makers : '1',
  }
}

export function studioModel(item) {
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

export function clearStudioNotes() {
  try { sessionStorage.removeItem(quoteKey) } catch { /* Storage unavailable. */ }
}

export function availabilityForDate(data, date) {
  const status = Array.isArray(data?.days) ? data.days.find(day => day?.date === date)?.status : ''
  if (status === 'available') return 'Space is showing. We’ll confirm a time and group size with you.'
  if (status === 'full') return 'This date looks full. Try another day or ask us about alternatives.'
  return 'We’ll confirm your date.'
}
