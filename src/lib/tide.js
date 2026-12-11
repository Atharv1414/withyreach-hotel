// A harmonic tide model for the island. The speeds of the six constituents are the real ones; the
// amplitudes and phases are invented, so the curve behaves like an east-coast tide (two highs a day,
// springs and neaps a fortnight apart) without predicting any real place. Never cross a real
// causeway with it.
import { addDays, DAY, HOUR, midnight, MIN } from './time.js'

const EPOCH = Date.UTC(2026, 0, 1)
const RAD = Math.PI / 180

export const CONSTITUENTS = [
  { name: 'M2', speed: 28.9841042, amp: 1.72, phase: 118 },
  { name: 'S2', speed: 30.0, amp: 0.55, phase: 160 },
  { name: 'N2', speed: 28.4397295, amp: 0.31, phase: 95 },
  { name: 'K2', speed: 30.0821373, amp: 0.15, phase: 157 },
  { name: 'K1', speed: 15.0410686, amp: 0.11, phase: 40 },
  { name: 'O1', speed: 13.9430356, amp: 0.13, phase: 330 },
]
/** Mean water level, metres above chart datum. */
export const MEAN = 2.95
/** The road is 2.4 m above datum. It is called clear below 2.0 m, from 20 minutes after the water
 * drops below that until 20 minutes before it comes back. Shorter than 45 minutes is too tight. */
export const CAUSEWAY = { top: 2.4, limit: 2.0, margin: 20 * MIN, shortest: 45 * MIN }
/** The range drawn on charts and gauges. */
export const SCALE = { low: 0, high: 6 }

export function height(ms) {
  const t = (ms - EPOCH) / HOUR
  let h = MEAN
  for (const c of CONSTITUENTS) h += c.amp * Math.cos((c.speed * t - c.phase) * RAD)
  return h
}

/** Metres per hour; positive while the tide is rising. */
export function rate(ms) {
  const t = (ms - EPOCH) / HOUR
  let r = 0
  for (const c of CONSTITUENTS) r -= c.amp * c.speed * RAD * Math.sin((c.speed * t - c.phase) * RAD)
  return r
}

/** Narrow [a, b] around the sign change of f to within tol milliseconds. */
function root(f, a, b, tol = 1000) {
  let fa = f(a)
  while (b - a > tol) {
    const mid = (a + b) / 2
    const fm = f(mid)
    if (fm > 0 === fa > 0) {
      a = mid
      fa = fm
    } else b = mid
  }
  return Math.round((a + b) / 2)
}

/** High and low waters between two instants, in order. */
export function extremes(from, to) {
  const out = []
  const step = 10 * MIN
  let a = from
  let ra = rate(a)
  for (let b = from + step; b <= to; b += step) {
    const rb = rate(b)
    if (ra > 0 !== rb > 0) {
      const at = root(rate, a, b)
      out.push({ type: ra > 0 ? 'high' : 'low', at, height: height(at) })
    }
    a = b
    ra = rb
  }
  return out
}

const ceilTo = (ms, unit) => Math.ceil(ms / unit) * unit
const floorTo = (ms, unit) => Math.floor(ms / unit) * unit

/**
 * Times the causeway is clear and overlap [from, to). Openings round up and closings round down to
 * five minutes, so a published time is never earlier or later than the model allows.
 */
export function windows(from, to, { limit = CAUSEWAY.limit, margin = CAUSEWAY.margin, shortest = CAUSEWAY.shortest } = {}) {
  const clear = (ms) => limit - height(ms)
  const step = 5 * MIN
  // A dry spell lasts well under six hours, so one that is open 12 hours before `from` has ended
  // before it, and its unknown start does not matter.
  const lo = from - 12 * HOUR
  const hi = to + 12 * HOUR
  const found = []
  let a = lo
  let fa = clear(lo)
  let dry = fa > 0 ? null : undefined
  for (let b = lo + step; b <= hi; b += step) {
    const fb = clear(b)
    if (fa <= 0 && fb > 0) dry = root(clear, a, b)
    else if (fa > 0 && fb <= 0) {
      if (dry) found.push([dry, root(clear, a, b)])
      dry = undefined
    }
    a = b
    fa = fb
  }
  return found
    .map(([start, end]) => {
      const opens = ceilTo(start + margin, 5 * MIN)
      const closes = floorTo(end - margin, 5 * MIN)
      const low = extremes(start, end).find((x) => x.type === 'low')
      return { opens, closes, length: closes - opens, low, short: closes - opens < shortest }
    })
    .filter((w) => w.length > 0 && w.closes > from && w.opens < to)
}

/** Everything a page needs to draw one London day. */
export function tideDay(key) {
  const from = midnight(key)
  const to = midnight(addDays(key, 1))
  return { key, from, to, extremes: extremes(from, to), windows: windows(from, to) }
}

/** Is the causeway clear at this instant, and when does that change? */
export function causewayAt(ms) {
  const list = windows(ms - HOUR, ms + 2 * DAY)
  const now = list.find((w) => w.opens <= ms && ms < w.closes)
  const next = list.find((w) => w.opens > ms && !w.short) ?? list.find((w) => w.opens > ms)
  const h = height(ms)
  return { open: Boolean(now), now, next, height: h, rising: rate(ms) > 0 }
}

/** The water as a share of the drawn range, 0 to 100. */
export const percent = (h) => Math.max(0, Math.min(100, ((h - SCALE.low) / (SCALE.high - SCALE.low)) * 100))

export const metres = (h) => `${h.toFixed(1)} m`

/** What a visitor standing at the causeway at `ms` should do. */
export function plan(ms) {
  const h = height(ms)
  const list = windows(ms - HOUR, ms + 2 * DAY)
  const now = list.find((w) => w.opens <= ms && ms < w.closes)
  const next = list.find((w) => w.opens > ms && !w.short)
  const water = `${metres(h)} and ${rate(ms) > 0 ? 'rising' : 'falling'}`
  if (now && now.closes - ms >= 15 * MIN) return { clear: true, water, until: now.closes, left: now.closes - ms, next }
  return { clear: false, water, tight: Boolean(now), left: now ? now.closes - ms : 0, next }
}
