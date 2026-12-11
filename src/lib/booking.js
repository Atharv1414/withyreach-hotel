// Booking rules. Availability is invented but stable: a hash of the room and the night, busier at
// weekends. A stay is a set of nights from the arrival date up to, not including, departure.
import { addDays, daysBetween, formatDay, midnight, weekday } from './time.js'
import { tideDay } from './tide.js'

export const MAX_NIGHTS = 14
export const BOOK_AHEAD = 300
export const MAX_GUESTS = 4
/** Rooms are ready from 14:00, and the island takes no new arrivals after 22:00. */
export const CHECK_IN = { from: 14, until: 22 }

export const EXTRAS = [
  { id: 'supper', name: 'Supper on the night you arrive', price: 34, per: 'guest' },
  { id: 'flask', name: 'Breakfast in a flask, for an early crossing home', price: 9, per: 'guest' },
  { id: 'dog', name: 'A dog: bed, bowls and towels', price: 20, per: 'stay', needs: 'dog' },
]

function hash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export const isWeekendNight = (key) => weekday(key) === 5 || weekday(key) === 6

export const isTaken = (room, key) => hash(`${room.slug}:${key}`) / 2 ** 32 < (isWeekendNight(key) ? 0.5 : 0.27)

export function nights(from, to) {
  const out = []
  for (let k = from; k < to; k = addDays(k, 1)) out.push(k)
  return out
}

export const nightPrice = (room, key) => (isWeekendNight(key) ? room.price.weekend : room.price.weekday)

export function bookable(key, today) {
  const ahead = daysBetween(today, key)
  return ahead >= 0 && ahead <= BOOK_AHEAD
}

/** Why a stay cannot be booked, or null if it can. */
export function stayProblem(room, from, to, today) {
  if (!from || !to) return 'Choose an arrival and a departure date.'
  if (!bookable(from, today)) return 'Arrival must be between today and 300 days ahead.'
  const list = nights(from, to)
  if (!list.length) return 'Departure must be after arrival.'
  if (list.length > MAX_NIGHTS) return `Stays are at most ${MAX_NIGHTS} nights.`
  if (room) {
    const taken = list.find((k) => isTaken(room, k))
    if (taken) return `${room.name} is taken on the night of ${formatDay(taken)}.`
  }
  if (list.length === 1 && weekday(from) === 6) return 'A Saturday night is part of a stay of two nights or more.'
  return null
}

/** Rooms that could take this stay for this many guests, cheapest first. */
export function roomsFor(list, from, to, guests, today) {
  return list
    .filter((r) => r.sleeps >= guests && !stayProblem(r, from, to, today))
    .map((r) => ({ room: r, total: nights(from, to).reduce((t, k) => t + nightPrice(r, k), 0) }))
    .sort((a, b) => a.total - b.total)
}

/** At least one room that sleeps this many is free on the night. */
export const anyFree = (list, key, guests = 1) => list.some((r) => r.sleeps >= guests && !isTaken(r, key))

export function extrasFor(room) {
  return EXTRAS.filter((x) => !x.needs || room?.[x.needs])
}

export function quote(room, { from, to, guests, extras = [] }) {
  const lines = nights(from, to).map((key) => ({ key, price: nightPrice(room, key), weekend: isWeekendNight(key) }))
  const added = extrasFor(room)
    .filter((x) => extras.includes(x.id))
    .map((x) => ({ id: x.id, name: x.name, amount: x.per === 'guest' ? x.price * guests : x.price }))
  const total = lines.reduce((t, l) => t + l.price, 0) + added.reduce((t, x) => t + x.amount, 0)
  return { nights: lines, extras: added, total }
}

export const money = (n) => `£${n.toLocaleString('en-GB')}`

/**
 * Crossings a guest could use to arrive: clear windows on the arrival day that are still open
 * after 14:00 and open before 22:00. If none is long enough, the inn's boat meets them instead.
 */
export function arrivalCrossings(key) {
  const day = tideDay(key)
  const from = midnight(key) + CHECK_IN.from * 3_600_000
  const until = midnight(key) + CHECK_IN.until * 3_600_000
  return day.windows.filter((w) => !w.short && w.closes > from + 30 * 60_000 && w.opens < until)
}

/** The first good window on the departure morning, if there is one before noon. */
export function departureCrossing(key) {
  const noon = midnight(key) + 12 * 3_600_000
  return tideDay(key).windows.find((w) => !w.short && w.closes > midnight(key) + 7 * 3_600_000 && w.opens < noon) ?? null
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function guestErrors({ name = '', email = '', phone = '' }) {
  const errors = {}
  if (name.trim().length < 2) errors.name = 'Enter the name the booking is for.'
  if (!EMAIL.test(email.trim())) errors.email = 'Enter an email address like name@example.com.'
  if (phone.trim() && !/^[+()\d\s-]{7,20}$/.test(phone.trim())) errors.phone = 'Enter a phone number, or leave it empty.'
  return errors
}

/** A short reference people can read over the phone: no 0, O, 1 or I. */
export function reference({ room, from, to, email }) {
  const abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
  let n = hash(`${room}|${from}|${to}|${email.trim().toLowerCase()}`)
  let out = ''
  for (let i = 0; i < 6; i++) {
    out += abc[n % abc.length]
    n = Math.floor(n / abc.length)
  }
  return `WR-${out}`
}
