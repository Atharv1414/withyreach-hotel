// Time on the island. All arithmetic is on UTC milliseconds. Only day boundaries and display use
// Europe/London, so the two clock changes a year are handled by Intl rather than by hand.
// A "key" is a calendar date in London written as YYYY-MM-DD.

export const MIN = 60_000
export const HOUR = 60 * MIN
export const DAY = 24 * HOUR
const TZ = 'Europe/London'

const pad = (n) => String(n).padStart(2, '0')

const parts = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
})

export function londonParts(ms) {
  const p = Object.fromEntries(parts.formatToParts(new Date(ms)).map((x) => [x.type, x.value]))
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute, s: +p.second }
}

/** Milliseconds London is ahead of UTC at this instant: 0 in winter, one hour in summer. */
export function offset(ms) {
  const whole = ms - (((ms % 1000) + 1000) % 1000)
  const p = londonParts(whole)
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - whole
}

export const dayKey = (ms) => {
  const p = londonParts(ms)
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`
}

const split = (key) => key.split('-').map(Number)

/** The instant London's clocks read 00:00 on this date. */
export function midnight(key) {
  const [y, m, d] = split(key)
  const wall = Date.UTC(y, m - 1, d)
  return wall - offset(wall - offset(wall))
}

export function addDays(key, n) {
  const [y, m, d] = split(key)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

export const isKey = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && addDays(s, 0) === s

/** 0 is Sunday, as in Date#getDay. */
export const weekday = (key) => {
  const [y, m, d] = split(key)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export const daysBetween = (a, b) => {
  const [y1, m1, d1] = split(a)
  const [y2, m2, d2] = split(b)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / DAY)
}

/** 23 hours in late March, 25 in late October, 24 otherwise. */
export const dayLength = (key) => midnight(addDays(key, 1)) - midnight(key)

export const monthKey = (key) => key.slice(0, 7)
export const firstOfMonth = (key) => `${key.slice(0, 7)}-01`
export function addMonths(key, n) {
  const [y, m] = split(key)
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 10)
}

const fmt = (options) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...options })
const clock = fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
// Keys are dates, not instants, so they are formatted at noon UTC where no clock change can move them.
const atNoon = (key) => {
  const [y, m, d] = split(key)
  return new Date(Date.UTC(y, m - 1, d, 12))
}
const dayFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })
const longFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })
const monthFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' })

export const formatTime = (ms) => clock.format(new Date(ms))
export const formatDay = (key) => dayFmt.format(atNoon(key))
export const formatLongDay = (key) => longFmt.format(atNoon(key))
export const formatMonth = (key) => monthFmt.format(atNoon(key))

/** "2 h 05 min", "40 min", "3 h". Rounded down to the minute: never promise more time than there is. */
export function formatSpan(ms) {
  const total = Math.max(0, Math.floor(ms / MIN))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${pad(m)} min` : `${h} h`
}

/** "Today", "Tomorrow" or the short date, from the visitor's today. */
export function relativeDay(key, today) {
  const d = daysBetween(today, key)
  return d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : formatDay(key)
}
