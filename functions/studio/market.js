// Only The Gem Lab's public, verified, available single-stone feed is eligible.
// The client supplies no URLs or seller information. Prices remain in USD cents.
const source = 'https://thegemlab.lk/api/design-stones'
const cuts = new Set('oval round emerald cushion pear marquise triangle trillion prism crystal hexagon octagon pentagon trapezoid kite heart halfmoon shield princess radiant baguette freeform cabochon'.split(' '))
const palette = {
  teal:'#008c88', pink:'#ef5396', violet:'#7b41d2', purple:'#7934cf', orange:'#f07723',
  red:'#c51231', green:'#009661', yellow:'#ecad1c', blue:'#1848c6', ruby:'#c51231',
  emerald:'#009661', gold:'#ecad1c', brown:'#b35527', white:'#afd1ee', black:'#423e49',
  peach:'#f38d63', grey:'#7a838a', colorless:'#bfd6ea', colourless:'#bfd6ea'
}
const label = value => typeof value === 'string' && /^[\p{L}][\p{L}\p{M} ’'()-]{0,59}$/u.test(value.trim())
  ? value.trim().replace(/ +/g, ' ') : ''
const reply = (stones, status = 200) => Response.json({currency:'USD',stones}, {
  status, headers:{
    'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff',
    'Cross-Origin-Resource-Policy':'same-origin', 'X-Robots-Tag':'noindex, nofollow'
  }
})

function listing(item) {
  if (typeof item?.code !== 'string' || !/^GL-[A-F0-9]{12}$/.test(item.code) ||
      !Number.isSafeInteger(item.price) || item.price <= 0 || item.price > 1e10 ||
      !Number.isFinite(item.carats) || item.carats < .001 || item.carats > 99999.999 ||
      Math.abs(item.carats * 1000 - Math.round(item.carats * 1000)) > 1e-7) return null
  const species = label(item.species), color = label(item.color)
  const shape = label(item.shape).toLowerCase().replace(/ cut$/, '')
  if (!species || !color || !cuts.has(shape) || typeof item.dimensions !== 'string' || item.dimensions.length > 120) return null
  const size = item.dimensions.trim().replaceAll(',','.').match(/^(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)(?:\s*[×x]\s*(\d+(?:\.\d+)?))?\s*(?:mm)?$/i)
  if (!size) return null
  const width = Math.min(+size[1], +size[2]), length = Math.max(+size[1], +size[2])
  const depth = size[3] ? +size[3] : undefined
  if (width < 1 || length > 18 || (depth !== undefined && (depth <= 0 || depth >= 18))) return null
  const tone = (color + ' ' + species).toLowerCase()
  const shade = Object.entries(palette).find(([key]) => tone.includes(key))?.[1] || '#8b817e'
  return {code:item.code, species, color, shade, shape, width, length,
    ...(depth ? {depth} : {}), carats:item.carats, price:item.price}
}

export async function onRequestGet({request}, send = fetch) {
  if (request.method !== 'GET' || new URL(request.url).search) return reply([],400)
  try {
    const res = await send(source,{
      method:'GET', credentials:'omit', redirect:'manual', headers:{Accept:'application/json'},
      signal:AbortSignal.timeout(4500)
    })
    if (!res.ok || res.redirected || !/^application\/json(?:\s*;|$)/i.test(res.headers.get('content-type') || '')) return reply([],503)
    const data = await res.json()
    if (data?.currency !== 'USD' || !Array.isArray(data.stones) || data.stones.length > 60) return reply([],503)
    const codes = new Set(), repeated = new Set()
    const rows = []
    for (const item of data.stones) {
      const row = listing(item)
      if (!row) continue
      if (codes.has(row.code)) repeated.add(row.code)
      else { codes.add(row.code); rows.push(row) }
    }
    return reply(rows.filter(row => !repeated.has(row.code)))
  } catch { return reply([],503) }
}
