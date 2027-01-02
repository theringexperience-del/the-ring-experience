import { addDays, availableTimes, colomboDate, isGuestStart } from './visit.js'

// A link is only a request to check a start. It never establishes availability.
export function requestedStart({ date, time }, now = Date.now()) {
  if (typeof date !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(date) || !isGuestStart(time)) return null
  const stamp = Date.parse(date + 'T00:00Z')
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== date) return null
  if (date > addDays(colomboDate(now), 180) || Date.parse(date + 'T' + time + '+05:30') <= now) return null
  return { date, time }
}

export async function checkWorkshopCalendar(params, signal) {
  const response = await fetch('/api/workshop-availability?' + new URLSearchParams(params), { cache:'no-store', signal })
  if (!response.ok) throw new Error('Calendar unavailable')
  return response.json()
}

// Most visits need one day lookup per visible package. When today is full,
// skip closed days using the public month summary. No time comes from that
// summary and a calendar failure never implies that a workshop is sold out.
export async function nextOpenings(tier, people, signal, onLaterLookup) {
  const today = colomboDate()
  async function starts(date) {
    if (date !== today) onLaterLookup?.()
    const result = await checkWorkshopCalendar({ date, tier, people }, signal)
    const times = availableTimes(result, date)
    if (!times) throw new Error('Incomplete schedule')
    return times.filter(time => requestedStart({ date, time })).slice(0, 2)
  }
  const times = await starts(today)
  if (times.length) return { date:today, times }

  const from = addDays(today, 1), until = addDays(today, 14)
  for (const month of new Set([from.slice(0,7), until.slice(0,7)])) {
    onLaterLookup?.()
    const data = await checkWorkshopCalendar({ month, tier, people }, signal)
    if (!Array.isArray(data?.days) || data.days.length > 31) throw new Error('Incomplete calendar')
    const day = data.days.filter(d => d?.status === 'available' && typeof d.date === 'string' &&
      d.date.startsWith(month + '-') && d.date >= from && d.date <= until &&
      requestedStart({ date:d.date, time:'00:00' })).map(d => d.date).sort()[0]
    if (day) {
      const upcoming = await starts(day)
      if (upcoming.length) return { date:day, times:upcoming }
      // The monthly view may have been cached before this date filled up.
      // Let the visitor check other dates instead of polling day after day.
      return null
    }
  }
  return null
}
