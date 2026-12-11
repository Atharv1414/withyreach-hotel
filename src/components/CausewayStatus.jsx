import useNow from '../hooks/useNow.js'
import { causewayAt } from '../lib/tide.js'
import { dayKey, formatSpan, formatTime, relativeDay } from '../lib/time.js'

/** "Causeway clear until 16:05" or "Causeway under water, clear from 19:25". */
export function describe(ms) {
  const s = causewayAt(ms)
  if (s.open) return { open: true, head: `Causeway clear until ${formatTime(s.now.closes)}`, sub: `${formatSpan(s.now.closes - ms)} left to cross` }
  if (!s.next) return { open: false, head: 'Causeway under water', sub: 'The boat runs until it clears' }
  const day = dayKey(s.next.opens) === dayKey(ms) ? '' : ` ${relativeDay(dayKey(s.next.opens), dayKey(ms)).toLowerCase()}`
  return { open: false, head: 'Causeway under water', sub: `Clear from ${formatTime(s.next.opens)}${day}` }
}

export default function CausewayStatus({ variant = 'chip' }) {
  const now = useNow()
  const s = describe(now)
  return (
    <p className={`status status--${variant}${s.open ? ' status--open' : ''}`}>
      <span className="status__dot" aria-hidden="true" />
      <span className="status__head">{s.head}</span>
      <span className="status__sub">{s.sub}</span>
    </p>
  )
}
