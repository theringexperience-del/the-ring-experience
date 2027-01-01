import { studioDestination } from '../api/studio-booking.js'
import { readWave } from '../../public-studio/showroom/wave.js'

const headers = {
  'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin', 'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow'
}
const reply = (status, body = { ok:false }) => Response.json(body, { status, headers })
const maxBody = 1024
const encoder = new TextEncoder()
const hex = bytes => Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('')

async function readSmallBody(request) {
  if (Number(request.headers.get('content-length')) > maxBody) return null
  if (!request.body) throw Error()
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal:true })
  let bytes = 0, text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBody) {
        reader.cancel().catch(() => {})
        return null
      }
      text += decoder.decode(value, { stream:true })
    }
    return JSON.parse(text + decoder.decode())
  } finally { reader.releaseLock() }
}

// Only exact pairs of bounded, numeric controls and metal identifiers cross
// the relay. Never accept a customer record, a model file or a media upload.
function controls(value) {
  const pair = readWave(value)
  if (!pair || value.some(ring => Object.keys(ring).some(k => !['metal','stone','knots','contour'].includes(k)))) return null
  return pair
}

function operation(body) {
  if (!body || typeof body.room !== 'string' || !/^[0-9a-f]{48}$/.test(body.room)) return null
  const { action, revision } = body
  if (!['new','read','edit','end'].includes(action)) return null
  const keys = ['action','room']
  const clean = { action }
  if (action === 'edit' || action === 'end') {
    if (!Number.isSafeInteger(revision) || revision < 1) return null
    keys.push('revision')
    clean.revision = revision
  }
  if (action === 'edit' || action === 'new') {
    const pair = controls(body.pair)
    if (!pair) return null
    keys.push('pair')
    clean.pair = pair
  }
  return Object.keys(body).every(k => keys.includes(k)) ? clean : null
}

// Short-lived edge limit. The backing store also applies hard workspace,
// creation and edit limits across Worker instances.
let currentMinute, counters = new Map()
function allowed(bucket, action, now) {
  const minute = Math.floor(now / 60000)
  if (currentMinute !== minute) { counters.clear(); currentMinute = minute }
  const counts = counters.get(bucket) || { all:0, create:0 }
  if (counters.size >= 4096 && !counters.has(bucket)) return false
  counters.set(bucket, counts)
  return ++counts.all <= 180 && (action !== 'new' || ++counts.create <= 8)
}

export async function onRequest({ request, env }, send = fetch) {
  const url = new URL(request.url)
  if (request.method !== 'POST') return reply(405)
  if (url.search) return reply(400)
  if (request.headers.get('origin') !== url.origin ||
      ![null,'same-origin'].includes(request.headers.get('sec-fetch-site'))) return reply(403)
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return reply(415)
  let body
  try { body = await readSmallBody(request) } catch { return reply(400) }
  if (body == null) return reply(413)
  const input = operation(body)
  if (!input) return reply(400)
  const target = studioDestination(env)
  if (!target.href) return reply(503)
  try {
    // The raw room fragment and visitor address never reach Ring Studio.
    // Only the keyed, rotating creation bucket can appear in the room table.
    const now = Date.now()
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    const key = await crypto.subtle.importKey('raw', encoder.encode(target.authorization),
      { name:'HMAC', hash:'SHA-256' }, false, ['sign'])
    const bucket = hex(await crypto.subtle.sign('HMAC', key,
      encoder.encode('wave/' + Math.floor(now / 1800000) + '/' + ip)))
    if (!allowed(bucket, input.action, now)) return reply(429)
    if (input.action === 'new') input.bucket = bucket
    input.roomHash = hex(await crypto.subtle.digest('SHA-256', encoder.encode(body.room)))
    const response = await send(new URL('/api/integrations/wave-rooms', target.href).href, {
      method:'POST', redirect:'manual', credentials:'omit', signal:AbortSignal.timeout(5000),
      headers:{ Authorization:target.authorization, 'Content-Type':'application/json', Accept:'application/json' },
      body:JSON.stringify(input)
    })
    if (response.redirected || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) return reply(503)
    if (!response.ok) return reply([400,404,409,429].includes(response.status) ? response.status : 503)
    const result = await readSmallBody(response)
    if (input.action === 'end') return result?.ended === true ? reply(200, { ended:true }) : reply(503)
    const pair = controls(result?.pair)
    if (!pair || !Number.isSafeInteger(result.revision) || result.revision < 1 ||
        !Number.isSafeInteger(result.expiresAt) || result.expiresAt > Date.now() + 1810000) return reply(503)
    if (result.expiresAt <= Date.now()) return reply(404)
    return reply(200, { pair, revision:result.revision, expiresAt:result.expiresAt })
  } catch { return reply(503) }
}
