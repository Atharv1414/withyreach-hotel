import { useEffect, useId, useRef, useState } from 'react'
import { addDays, addMonths, daysBetween, firstOfMonth, formatLongDay, formatMonth, weekday } from '../lib/time.js'

const HEAD = [
  ['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday'],
  ['Fri', 'Friday'], ['Sat', 'Saturday'], ['Sun', 'Sunday'],
]
const mondayIndex = (key) => (weekday(key) + 6) % 7

function sameDayNextMonth(key, n) {
  const first = addMonths(key, n)
  const length = daysBetween(first, addMonths(first, 1))
  return addDays(first, Math.min(Number(key.slice(8)) - 1, length - 1))
}

/**
 * A month for choosing an arrival and then a departure. The grid is one tab stop: arrow keys move
 * by day and week, Home and End to the ends of the week, Page Up and Page Down by month.
 * `blocked(key)` gives the reason a date cannot be chosen now, or an empty string.
 */
export default function Calendar({ today, from, to, blocked, onPick }) {
  const [focus, setFocus] = useState(from ?? today)
  const [month, setMonth] = useState(firstOfMonth(from ?? today))
  const grid = useRef(null)
  const moved = useRef(false)
  const caption = useId()

  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    grid.current?.querySelector(`[data-key="${focus}"]`)?.focus()
  }, [focus, month])

  const go = (key, move = true) => {
    const k = daysBetween(today, key) < 0 ? today : key
    moved.current = move
    setFocus(k)
    setMonth(firstOfMonth(k))
  }

  const onKey = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
    let next
    if (step) next = addDays(focus, step)
    else if (e.key === 'Home') next = addDays(focus, -mondayIndex(focus))
    else if (e.key === 'End') next = addDays(focus, 6 - mondayIndex(focus))
    else if (e.key === 'PageUp') next = sameDayNextMonth(focus, -1)
    else if (e.key === 'PageDown') next = sameDayNextMonth(focus, 1)
    else return
    e.preventDefault()
    go(next)
  }

  const first = month
  const length = daysBetween(first, addMonths(first, 1))
  const lead = mondayIndex(first)
  const weeks = Math.ceil((lead + length) / 7)
  const stop = firstOfMonth(focus) === month ? focus : daysBetween(today, first) > 0 ? first : today
  const canGoBack = daysBetween(firstOfMonth(today), first) > 0

  const cell = (i) => {
    const key = addDays(first, i - lead)
    if (firstOfMonth(key) !== month) return <td key={i} />
    const past = daysBetween(today, key) < 0
    const reason = past ? 'in the past' : blocked(key)
    const ends = key === from ? 'arrival' : key === to ? 'departure' : ''
    const between = from && to && daysBetween(from, key) > 0 && daysBetween(key, to) > 0
    const cls = ['calendar__day', ends && `calendar__day--${ends}`, between && 'calendar__day--between', key === today && 'calendar__day--today', reason && 'calendar__day--blocked']
    return (
      <td key={i} role="gridcell">
        <button
          type="button"
          data-key={key}
          className={cls.filter(Boolean).join(' ')}
          tabIndex={key === stop ? 0 : -1}
          aria-label={[formatLongDay(key), ends, between && 'staying', reason].filter(Boolean).join(', ')}
          aria-pressed={Boolean(ends)}
          aria-disabled={Boolean(reason)}
          onClick={() => {
            go(key, false)
            if (!reason) onPick(key)
          }}
        >
          {Number(key.slice(8))}
        </button>
      </td>
    )
  }

  return (
    <div className="calendar">
      <div className="calendar__bar">
        <button type="button" className="calendar__nav" disabled={!canGoBack} onClick={() => go(addMonths(month, -1), false)}>
          <span aria-hidden="true">←</span> <span className="visually-hidden">Previous month</span>
        </button>
        <p id={caption} className="calendar__month" aria-live="polite">{formatMonth(month)}</p>
        <button type="button" className="calendar__nav" onClick={() => go(addMonths(month, 1), false)}>
          <span className="visually-hidden">Next month</span> <span aria-hidden="true">→</span>
        </button>
      </div>
      <table className="calendar__grid" role="grid" aria-labelledby={caption} ref={grid} onKeyDown={onKey}>
        <thead>
          <tr>
            {HEAD.map(([short, long]) => (
              <th key={short} scope="col" abbr={long}>{short}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: weeks }, (_, w) => (
            <tr key={w}>{Array.from({ length: 7 }, (_, d) => cell(w * 7 + d))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
