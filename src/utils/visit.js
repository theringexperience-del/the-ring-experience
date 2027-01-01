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

// Never offer guessed or malformed times if the response is stale or incomplete.
export function availableTimes(data, date) {
  if (data?.date !== date || data?.timeZone !== 'Asia/Colombo' || !Array.isArray(data.times) || data.times.length > 12 ||
      data.times.some(t => typeof t !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return null
  return [...new Set(data.times)].sort()
}

export function visitPayload({ source, tier, packageName, makers, preferredDate, preferredTime, name, email, phone, message, newsletterConsent }) {
  if (preferredTime && (!preferredDate || !['1','2','3'].includes(makers))) throw new Error('Choose the date and number of makers first.')
  return {
    source, tier, packageName, makers, preferredDate, ...(preferredTime ? { preferredTime } : {}),
    name:name.trim(), email:email.trim(), phone:phone.trim(), message:message.trim(), newsletterConsent:Boolean(newsletterConsent)
  }
}
