// Calendar dates stay in the workshop's time zone, even on a visitor's phone.
const DAY = 86400000
export const colomboDate = (now = Date.now()) => new Date(now + 19800000).toISOString().slice(0, 10)
export const addDays = (date, days) => new Date(Date.parse(date + 'T00:00Z') + days * DAY).toISOString().slice(0, 10)
export const displayDay = (date, options = { weekday:'short', day:'numeric', month:'short', year:'numeric' }) =>
  new Date(date + 'T00:00Z').toLocaleDateString('en-GB', { ...options, timeZone:'UTC' })
export const displayTime = time => {
  const [hours, minutes] = time.split(':')
  return (Number(hours) % 12 || 12) + ':' + minutes + (Number(hours) < 12 ? ' am' : ' pm')
}

// The website and its server relay accept at most one day's worth of minutes.
// Only Studio decides which starts are actually available.
export function availableTimes(data, date) {
  if (data?.date !== date || data?.timeZone !== 'Asia/Colombo' || !Array.isArray(data.times) || data.times.length > 1440 ||
      data.times.some(t => typeof t !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return null
  return [...new Set(data.times)].sort()
}

export function groupStarts(times) {
  const groups = new Map()
  for (const time of times) {
    const hour = time.slice(0, 2)
    if (!groups.has(hour)) groups.set(hour, { hour, label:displayTime(time).replace(/:\d\d/, ''), times:[] })
    groups.get(hour).times.push(time)
  }
  return [...groups.values()]
}

// The native picker includes every minute in this hour. Shortcuts stay
// inside the same list, even if another booking leaves an irregular gap.
export function quickStarts(times) {
  if (times.length <= 4) return times
  const quarters = times.filter(time => Number(time.slice(3)) % 15 === 0)
  return [...new Set([times[0], ...quarters, times.at(-1)])].slice(0, 4)
}

export function visitPayload({ source, tier, packageName, makers, preferredDate, preferredTime, name, email, phone, message, newsletterConsent }) {
  if (preferredTime && (!preferredDate || !['1','2','3'].includes(makers))) throw new Error('Choose the date and number of makers first.')
  return {
    source, tier, packageName, makers, preferredDate, ...(preferredTime ? { preferredTime } : {}),
    name:name.trim(), email:email.trim(), phone:phone.trim(), message:message.trim(), newsletterConsent:Boolean(newsletterConsent)
  }
}
