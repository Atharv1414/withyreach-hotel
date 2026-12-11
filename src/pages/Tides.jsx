import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import WakeSlider from '../components/bits/WakeSlider.jsx'
import TideCurve from '../components/TideCurve.jsx'
import useNow from '../hooks/useNow.js'
import useTitle from '../hooks/useTitle.js'
import { plan, tideDay } from '../lib/tide.js'
import { addDays, dayKey, daysBetween, dayLength, formatLongDay, formatSpan, formatTime, isKey, MIN, relativeDay } from '../lib/time.js'

const DAYS = 14

export default function Tides() {
  useTitle('Tide times')
  const now = useNow()
  const today = dayKey(now)
  const [params] = useSearchParams()
  const asked = params.get('day')
  const key = isKey(asked) && daysBetween(today, asked) >= 0 && daysBetween(today, asked) < DAYS ? asked : today
  const day = tideDay(key)
  const last = dayLength(key) / MIN - 5
  const start = key === today ? Math.min(last, Math.floor((now - day.from) / MIN / 5) * 5) : 9 * 60
  const [picked, setPicked] = useState({ key, minute: start })
  const minute = picked.key === key ? picked.minute : start
  const at = day.from + minute * MIN
  const p = plan(at)
  const fortnight = Array.from({ length: DAYS }, (_, i) => tideDay(addDays(today, i)))

  const nextText = (w) => (w ? `${formatTime(w.opens)}${dayKey(w.opens) === key ? '' : ` ${relativeDay(dayKey(w.opens), today).toLowerCase()}`}` : 'not in the next two days')

  return (
    <div className="wrap page">
      <h1>Tide times and crossings</h1>
      <p className="page__lede">
        The causeway is clear when the water at the island is below 2.0 metres, with twenty minutes kept spare at
        each end. Times are UK time. <strong>These are invented tides for an invented island.</strong>
      </p>

      <nav className="days" aria-label="Choose a day">
        <ul>
          {fortnight.map((d) => (
            <li key={d.key}>
              <Link
                to={d.key === today ? '/tides' : `/tides?day=${d.key}`}
                replace
                aria-current={d.key === key ? 'true' : undefined}
                className="days__day"
              >
                <span>{relativeDay(d.key, today)}</span>
                <span className="days__count">{d.windows.filter((w) => !w.short).length || 'No'} {d.windows.filter((w) => !w.short).length === 1 ? 'crossing' : 'crossings'}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section className="tide-day" aria-labelledby="day-title">
        <h2 id="day-title">{formatLongDay(key)}</h2>
        <TideCurve day={day} now={key === today ? now : null} mark={at} />

        <div className="planner">
          <h3 id="plan-title">Plan a crossing</h3>
          <p className="planner__hint">Move the slider to the time you would reach the causeway.</p>
          <WakeSlider
            value={minute}
            min={0}
            max={last}
            step={5}
            bars={48}
            height={52}
            restHeight={10}
            gap={3}
            fillColor="var(--sea)"
            trackColor="var(--line)"
            ariaLabel="Time you reach the causeway"
            formatValue={(m) => formatTime(day.from + m * MIN)}
            showValue
            onChange={(m) => setPicked({ key, minute: m })}
          />
          <div className={`planner__answer${p.clear ? ' planner__answer--clear' : ''}`} aria-live="polite">
            <p className="planner__head">
              {p.clear ? `At ${formatTime(at)} the road is clear.` : `At ${formatTime(at)} the road is ${p.tight ? 'about to flood' : 'under water'}.`}
            </p>
            <p>
              The water is {p.water}.{' '}
              {p.clear
                ? `It stays clear until ${formatTime(p.until)}, ${formatSpan(p.left)} from then.`
                : p.tight
                  ? `Only ${formatSpan(p.left)} of the window is left, which is too little to start across. Next clear from ${nextText(p.next)}.`
                  : `Next clear from ${nextText(p.next)}.`}
            </p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="table-title">
        <h2 id="table-title">The next two weeks</h2>
        <div className="table-scroll" role="region" aria-label="Tide table, scrolls sideways on small screens" tabIndex={0}>
          <table className="tide-table">
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Low water</th>
                <th scope="col">Clear to cross</th>
              </tr>
            </thead>
            <tbody>
              {fortnight.map((d) => {
                const good = d.windows.filter((w) => !w.short && w.opens >= d.from)
                return (
                  <tr key={d.key}>
                    <th scope="row">{relativeDay(d.key, today)}</th>
                    <td>{d.extremes.filter((e) => e.type === 'low').map((e) => `${formatTime(e.at)} (${e.height.toFixed(1)} m)`).join(', ')}</td>
                    <td>{good.length ? good.map((w) => `${formatTime(w.opens)}–${formatTime(w.closes)}`).join(', ') : 'Boat only'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
