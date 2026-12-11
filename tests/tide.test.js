import { describe, expect, it } from 'vitest'
import { CAUSEWAY, causewayAt, extremes, height, percent, plan, tideDay, windows } from '../src/lib/tide.js'
import { addDays, DAY, formatTime, HOUR, MIN } from '../src/lib/time.js'

const START = Date.UTC(2027, 0, 1)

describe('tide model', () => {
  const list = extremes(START, START + 30 * DAY)

  it('alternates high and low water about every six hours', () => {
    for (let i = 1; i < list.length; i++) {
      expect(list[i].type).not.toBe(list[i - 1].type)
      const gap = (list[i].at - list[i - 1].at) / HOUR
      expect(gap).toBeGreaterThan(4.5)
      expect(gap).toBeLessThan(8)
    }
    expect(list.length).toBeGreaterThan(110)
  })

  it('has a higher high water than the low water either side of it', () => {
    for (let i = 1; i < list.length - 1; i++) {
      if (list[i].type === 'high') expect(list[i].height).toBeGreaterThan(Math.max(list[i - 1].height, list[i + 1].height))
    }
  })

  it('gets springs and neaps: the range swings over a fortnight', () => {
    const ranges = []
    for (let i = 1; i < list.length; i++) ranges.push(Math.abs(list[i].height - list[i - 1].height))
    expect(Math.max(...ranges)).toBeGreaterThan(4)
    expect(Math.min(...ranges)).toBeLessThan(2.8)
  })

  it('finds the turning points to within a minute', () => {
    for (const e of list.slice(0, 10)) {
      const sign = e.type === 'high' ? 1 : -1
      expect(sign * (e.height - height(e.at - MIN))).toBeGreaterThanOrEqual(0)
      expect(sign * (e.height - height(e.at + MIN))).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('causeway windows', () => {
  const found = windows(START, START + 60 * DAY)

  it('keeps the water below the limit for the whole of every window', () => {
    for (const w of found) {
      for (let t = w.opens; t <= w.closes; t += 5 * MIN) expect(height(t)).toBeLessThan(CAUSEWAY.limit)
    }
  })

  it('keeps the safety margin: just outside it, the water is over the limit', () => {
    for (const w of found) {
      expect(height(w.opens - CAUSEWAY.margin - 5 * MIN)).toBeGreaterThan(CAUSEWAY.limit)
      expect(height(w.closes + CAUSEWAY.margin + 5 * MIN)).toBeGreaterThan(CAUSEWAY.limit)
    }
  })

  it('publishes times on five-minute marks, opening late and closing early', () => {
    for (const w of found) {
      expect(w.opens % (5 * MIN)).toBe(0)
      expect(w.closes % (5 * MIN)).toBe(0)
      expect(w.length).toBe(w.closes - w.opens)
      expect(w.short).toBe(w.length < CAUSEWAY.shortest)
    }
  })

  it('has a low water inside each window', () => {
    for (const w of found) expect(w.low.height).toBeLessThan(CAUSEWAY.limit)
  })

  it('has some neap days with no usable crossing, as a real tidal island does', () => {
    let k = '2027-01-01'
    let none = 0
    for (let i = 0; i < 60; i++, k = addDays(k, 1)) if (!tideDay(k).windows.some((w) => !w.short)) none++
    expect(none).toBeGreaterThan(0)
    expect(none).toBeLessThan(10)
  })

  it('gives a fixed timetable for a known day (a change to the model must be deliberate)', () => {
    const day = tideDay('2027-05-14')
    expect(day.windows.map((w) => `${formatTime(w.opens)}-${formatTime(w.closes)}`)).toEqual(['06:45-10:00', '19:25-22:15'])
  })

  it('draws a 23-hour day on the day the clocks go forward', () => {
    const day = tideDay('2027-03-28')
    expect(day.to - day.from).toBe(23 * HOUR)
  })
})

describe('what to tell someone at the causeway', () => {
  const w = windows(START, START + 3 * DAY).find((x) => !x.short)

  it('says clear, and until when, inside a window', () => {
    const p = plan(w.opens + 30 * MIN)
    expect(p.clear).toBe(true)
    expect(p.until).toBe(w.closes)
    expect(causewayAt(w.opens + 30 * MIN).open).toBe(true)
  })

  it('says it is too tight in the last few minutes, and points to the next window', () => {
    const p = plan(w.closes - 10 * MIN)
    expect(p.clear).toBe(false)
    expect(p.tight).toBe(true)
    expect(p.next.opens).toBeGreaterThan(w.closes)
  })

  it('says under water before the window opens', () => {
    const p = plan(w.opens - 2 * HOUR)
    expect(p.clear).toBe(false)
    expect(p.tight).toBe(false)
    expect(p.next.opens).toBe(w.opens)
    expect(causewayAt(w.opens - 2 * HOUR).next.opens).toBe(w.opens)
  })

  it('maps heights onto the gauge and clamps the ends', () => {
    expect(percent(3)).toBe(50)
    expect(percent(-1)).toBe(0)
    expect(percent(9)).toBe(100)
  })
})
