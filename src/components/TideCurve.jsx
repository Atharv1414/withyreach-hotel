import { useId } from 'react'
import { CAUSEWAY, height, SCALE } from '../lib/tide.js'
import { formatLongDay, formatTime, HOUR, MIN, offset } from '../lib/time.js'

const W = 720
const PAD = { left: 34, right: 12, top: 26, bottom: 26 }

/** Wall-clock hour h on a London day, even on the days the clocks change. */
const atHour = (from, h) => {
  const t = from + h * HOUR
  return t - (offset(t) - offset(from))
}

/**
 * One day of tide as an SVG chart: the water, the level the road clears at, the clear windows, the
 * highs and lows, and optional "now" and "planned" lines. The description says it all in words.
 */
export default function TideCurve({ day, now = null, mark = null, compact = false }) {
  const id = useId()
  const H = compact ? 150 : 230
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const x = (ms) => PAD.left + ((ms - day.from) / (day.to - day.from)) * plotW
  const y = (h) => PAD.top + (1 - (h - SCALE.low) / (SCALE.high - SCALE.low)) * plotH
  const pts = []
  for (let t = day.from; t <= day.to; t += 10 * MIN) pts.push(`${x(t).toFixed(1)},${y(height(t)).toFixed(1)}`)
  const line = `M${pts.join('L')}`
  const area = `${line}L${x(day.to)},${y(SCALE.low)}L${x(day.from)},${y(SCALE.low)}Z`
  const inDay = (ms) => ms != null && ms >= day.from && ms <= day.to
  const clip = (ms) => Math.min(day.to, Math.max(day.from, ms))

  const said = [
    ...day.extremes.map((e) => `${e.type} water ${formatTime(e.at)}, ${e.height.toFixed(1)} metres`),
    day.windows.length
      ? `causeway clear ${day.windows.map((w) => `${formatTime(w.opens)} to ${formatTime(w.closes)}${w.short ? ' (too short to use)' : ''}`).join(' and ')}`
      : 'the causeway does not clear',
  ].join('; ')

  return (
    <svg className={`tide-curve${compact ? ' tide-curve--compact' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}t ${id}d`}>
      <title id={`${id}t`}>{`Tide on ${formatLongDay(day.key)}`}</title>
      <desc id={`${id}d`}>{said}.</desc>
      {day.windows.map((w) => (
        <g key={w.opens} className={`tide-curve__window${w.short ? ' tide-curve__window--short' : ''}`}>
          <rect x={x(clip(w.opens))} y={PAD.top - 18} width={Math.max(1, x(clip(w.closes)) - x(clip(w.opens)))} height={plotH + 18} rx="4" />
          {x(clip(w.closes)) - x(clip(w.opens)) > 92 && (
            <text x={x(clip(w.opens)) + 6} y={PAD.top - 5}>{w.short ? 'Too short' : `Clear ${formatTime(w.opens)}–${formatTime(w.closes)}`}</text>
          )}
        </g>
      ))}
      {[0, 2, 4, 6].map((m) => (
        <g key={m} className="tide-curve__grid">
          <line x1={PAD.left} x2={W - PAD.right} y1={y(m)} y2={y(m)} />
          <text x={PAD.left - 8} y={y(m) + 4} textAnchor="end">{`${m}m`}</text>
        </g>
      ))}
      <path className="tide-curve__water" d={area} />
      <path className="tide-curve__line" d={line} />
      <line className="tide-curve__road" x1={PAD.left} x2={W - PAD.right} y1={y(CAUSEWAY.limit)} y2={y(CAUSEWAY.limit)} />
      {!compact && <text className="tide-curve__road-label" x={W - PAD.right - 4} y={y(CAUSEWAY.limit) - 6} textAnchor="end">road clears below 2.0 m</text>}
      {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => {
        const t = atHour(day.from, h)
        return (
          <text key={h} className={`tide-curve__hour${h % 6 ? ' tide-curve__hour--minor' : ''}`} x={x(t)} y={H - 7} textAnchor={h ? 'middle' : 'start'}>{`${String(h).padStart(2, '0')}:00`}</text>
        )
      })}
      {day.extremes.map((e) => (
        <g key={e.at} className={`tide-curve__extreme tide-curve__extreme--${e.type}`}>
          <circle cx={x(e.at)} cy={y(e.height)} r="3.5" />
          {!compact && (
            <text x={x(e.at)} y={y(e.height) + (e.type === 'high' ? -10 : 18)} textAnchor="middle">
              {`${e.type === 'high' ? 'HW' : 'LW'} ${formatTime(e.at)}`}
            </text>
          )}
        </g>
      ))}
      {inDay(now) && (
        <g className="tide-curve__now">
          <line x1={x(now)} x2={x(now)} y1={PAD.top} y2={H - PAD.bottom} />
          <circle cx={x(now)} cy={y(height(now))} r="5" />
        </g>
      )}
      {inDay(mark) && (
        <g className="tide-curve__mark">
          <line x1={x(mark)} x2={x(mark)} y1={PAD.top} y2={H - PAD.bottom} />
          <circle cx={x(mark)} cy={y(height(mark))} r="5" />
        </g>
      )}
    </svg>
  )
}
