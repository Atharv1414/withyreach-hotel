import { describe, expect, it } from 'vitest'
import { bySlug, rooms } from '../src/data/rooms.js'
import {
  arrivalCrossings, CHECK_IN, departureCrossing, extrasFor, guestErrors, isTaken, isWeekendNight, nights, quote, reference,
  roomsFor, stayProblem,
} from '../src/lib/booking.js'
import { addDays, midnight } from '../src/lib/time.js'

const TODAY = '2027-05-03' // a Monday
const room = bySlug.mudlark
const free = (r, from, n) => nights(from, addDays(from, n)).every((k) => !isTaken(r, k))
const firstFree = (r, n, from = TODAY, pred = () => true) => {
  for (let k = from, i = 0; i < 200; i++, k = addDays(k, 1)) if (free(r, k, n) && pred(k)) return k
  throw new Error('none free')
}

describe('availability', () => {
  it('is stable for a room and night', () => {
    expect(isTaken(room, '2027-05-14')).toBe(isTaken(room, '2027-05-14'))
  })

  it('is busier on Friday and Saturday nights', () => {
    let weekend = [0, 0]
    let week = [0, 0]
    for (const r of rooms) {
      for (let k = '2027-01-04', i = 0; i < 364; i++, k = addDays(k, 1)) {
        const bucket = isWeekendNight(k) ? weekend : week
        bucket[0] += isTaken(r, k) ? 1 : 0
        bucket[1] += 1
      }
    }
    expect(weekend[0] / weekend[1]).toBeGreaterThan(0.4)
    expect(week[0] / week[1]).toBeLessThan(0.35)
  })
})

describe('stay rules', () => {
  it('refuses stays in the past, backwards, too long or over a taken night', () => {
    expect(stayProblem(room, '2027-05-01', '2027-05-04', TODAY)).toMatch(/Arrival must be/)
    expect(stayProblem(room, '2027-05-10', '2027-05-10', TODAY)).toMatch(/after arrival/)
    expect(stayProblem(null, '2027-05-10', '2027-05-30', TODAY)).toMatch(/at most 14/)
    let k = TODAY
    while (!isTaken(room, k)) k = addDays(k, 1)
    expect(stayProblem(room, addDays(k, -1), addDays(k, 1), TODAY)).toMatch(/Mudlark is taken on the night of/)
  })

  it('needs two nights for a stay that starts on a Saturday', () => {
    expect(stayProblem(null, '2027-05-08', '2027-05-09', TODAY)).toMatch(/Saturday/)
    expect(stayProblem(null, '2027-05-07', '2027-05-08', TODAY)).toBeNull()
  })

  it('accepts a free stay', () => {
    const from = firstFree(room, 3)
    expect(stayProblem(room, from, addDays(from, 3), TODAY)).toBeNull()
  })

  it('offers only rooms that sleep everyone and are free every night, cheapest first', () => {
    const from = '2027-05-17'
    const to = '2027-05-19'
    const list = roomsFor(rooms, from, to, 3, TODAY)
    for (const { room: r } of list) {
      expect(r.sleeps).toBeGreaterThanOrEqual(3)
      expect(free(r, from, 2)).toBe(true)
    }
    const totals = list.map((x) => x.total)
    expect(totals).toEqual([...totals].sort((a, b) => a - b))
  })
})

describe('prices', () => {
  it('charges weekend rates on Friday and Saturday nights', () => {
    const q = quote(room, { from: '2027-05-06', to: '2027-05-09', guests: 2 })
    expect(q.nights.map((n) => n.price)).toEqual([125, 145, 145])
    expect(q.total).toBe(415)
  })

  it('charges extras per guest or per stay', () => {
    const q = quote(room, { from: '2027-05-10', to: '2027-05-12', guests: 2, extras: ['supper', 'dog', 'flask'] })
    expect(q.extras).toEqual([
      { id: 'supper', name: expect.any(String), amount: 68 },
      { id: 'flask', name: expect.any(String), amount: 18 },
      { id: 'dog', name: expect.any(String), amount: 20 },
    ])
    expect(q.total).toBe(250 + 106)
  })

  it('offers the dog extra only in rooms that take dogs', () => {
    expect(extrasFor(bySlug.mudlark).map((x) => x.id)).toContain('dog')
    expect(extrasFor(bySlug.curlew).map((x) => x.id)).not.toContain('dog')
    const q = quote(bySlug.curlew, { from: '2027-05-10', to: '2027-05-11', guests: 1, extras: ['dog'] })
    expect(q.extras).toEqual([])
  })
})

describe('crossings for a booking', () => {
  it('offers arrival crossings that are long enough and inside check-in hours', () => {
    for (let k = TODAY, i = 0; i < 30; i++, k = addDays(k, 1)) {
      for (const w of arrivalCrossings(k)) {
        expect(w.short).toBe(false)
        expect(w.closes).toBeGreaterThan(midnight(k) + CHECK_IN.from * 3_600_000)
        expect(w.opens).toBeLessThan(midnight(k) + CHECK_IN.until * 3_600_000)
      }
    }
  })

  it('finds a morning crossing home when there is one', () => {
    const w = departureCrossing('2027-05-14')
    expect(w && w.opens).toBeLessThan(midnight('2027-05-14') + 12 * 3_600_000)
  })
})

describe('guest details', () => {
  it('needs a name and a real-looking email; the phone is optional', () => {
    expect(guestErrors({ name: 'A', email: 'nope' })).toEqual({ name: expect.any(String), email: expect.any(String) })
    expect(guestErrors({ name: 'Ada Moss', email: 'ada@example.com' })).toEqual({})
    expect(guestErrors({ name: 'Ada Moss', email: 'ada@example.com', phone: 'call me' })).toHaveProperty('phone')
  })

  it('makes a readable reference that does not change and ignores email case', () => {
    const a = reference({ room: 'curlew', from: '2027-05-10', to: '2027-05-12', email: 'Ada@Example.com ' })
    const b = reference({ room: 'curlew', from: '2027-05-10', to: '2027-05-12', email: 'ada@example.com' })
    expect(a).toBe(b)
    expect(a).toMatch(/^WR-[2-9A-HJ-NP-Z]{6}$/)
  })
})
