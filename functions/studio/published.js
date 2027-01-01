import { collectionModel } from '../../public-studio/designer/collection-model.js'

// Only previously published public records. This relay never accesses the
// booking token, requests a staff route or forwards a visitor's headers.
const recordId = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
const cursor = /^[1-9][0-9]{0,14}$/
const reply = (items = [], next = null, status = 200) => Response.json({ items, next }, {
  status, headers: {
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
  },
})

function publicRecord(row) {
  if (typeof row?.id !== 'string' || !recordId.test(row.id)) return null
  if (typeof row.title !== 'string' || !row.title.trim() || row.title.length > 60 ||
    /[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(row.title)) return null
  const model = collectionModel(row.model)
  if (!model) return null
  const item = { id: row.id, title: row.title.trim(), model }
  if (typeof row.date === 'string' && /^20\d\d-\d\d-\d\d$/.test(row.date) &&
      Number.isFinite(Date.parse(row.date)) && new Date(row.date).toISOString().slice(0,10) === row.date) item.date = row.date
  return item
}

export async function onRequestGet({ request, env }, send = fetch) {
  if (request.method !== 'GET') return reply([], null, 405)
  const query = new URL(request.url).searchParams
  const id = query.get('id'), before = query.get('before')
  if ([...query.keys()].length > 1 || (id !== null && !recordId.test(id)) ||
      (before !== null && !cursor.test(before)) || [...query.keys()].some(k => k !== 'id' && k !== 'before')) {
    return reply([], null, 400)
  }
  try {
    const target = new URL(env?.STUDIO_WEBSITE_INTAKE_URL)
    if (target.protocol !== 'https:' || target.pathname !== '/api/integrations/website-requests' ||
        target.username || target.password || target.search || target.hash) return reply()
    const url = new URL('/studio/collection' + (id ? '/' + id : ''), target.origin)
    if (before) url.searchParams.set('before', before)
    const response = await send(url.href, {
      method:'GET', credentials:'omit', redirect:'manual', headers:{ Accept:'application/json' },
      signal:AbortSignal.timeout(4000),
    })
    if (!response.ok || response.redirected || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) return reply()
    const data = await response.json()
    if (id) {
      const item = publicRecord(data)
      return item?.id === id ? reply([item]) : reply()
    }
    if (!Array.isArray(data?.items) || data.items.length > 24) return reply()
    const next = Number.isSafeInteger(data.next) && cursor.test(String(data.next)) &&
      (!before || data.next < Number(before)) ? data.next : null
    return reply(data.items.map(publicRecord).filter(Boolean), next)
  } catch { return reply() }
}
