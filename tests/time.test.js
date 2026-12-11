import { describe, expect, it } from 'vitest'
import { addDays, addMonths, dayKey, dayLength, daysBetween, formatSpan, formatTime, HOUR, isKey, midnight, MIN, weekday } from '../src/lib/time.js'

describe('London days', () => {
  it('starts each day at London midnight, in winter and in summer', () => {
    expect(midnight('2027-01-15')).toBe(Date.UTC(2027, 0, 15))
    expect(midnight('2027-07-15')).toBe(Date.UTC(2027, 6, 14, 23))
  })

  it('has a 23-hour day when the clocks go forward and a 25-hour day when they go back', () => {
    expect(dayLength('2027-03-28')).toBe(23 * HOUR)
    expect(dayLength('2027-10-31')).toBe(25 * HOUR)
    expect(dayLength('2027-06-01')).toBe(24 * HOUR)
  })

  it('puts 23:30 UTC in June on the next London day', () => {
    expect(dayKey(Date.UTC(2027, 5, 1, 23, 30))).toBe('2027-06-02')
    expect(formatTime(Date.UTC(2027, 5, 1, 23, 30))).toBe('00:30')
  })

  it('does calendar arithmetic on keys without drifting across months, years or clock changes', () => {
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-01')
    expect(daysBetween('2027-03-27', '2027-04-03')).toBe(7)
    expect(weekday('2027-05-14')).toBe(5)
  })

  it('rejects dates that do not exist', () => {
    expect(isKey('2027-02-28')).toBe(true)
    expect(isKey('2027-02-30')).toBe(false)
    expect(isKey('14/05/2027')).toBe(false)
    expect(isKey(null)).toBe(false)
  })

  it('rounds spans down, never promising time that is not there', () => {
    expect(formatSpan(59 * MIN + 59_000)).toBe('59 min')
    expect(formatSpan(2 * HOUR + 5 * MIN)).toBe('2 h 05 min')
    expect(formatSpan(3 * HOUR)).toBe('3 h')
    expect(formatSpan(-5)).toBe('0 min')
  })
})
