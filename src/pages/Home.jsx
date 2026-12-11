import { Link } from 'react-router-dom'
import SloshGauge from '../components/bits/SloshGauge.jsx'
import Waves from '../components/bits/Waves.jsx'
import { describe } from '../components/CausewayStatus.jsx'
import RoomView from '../components/RoomView.jsx'
import TideCurve from '../components/TideCurve.jsx'
import { bySlug } from '../data/rooms.js'
import useNow from '../hooks/useNow.js'
import useTitle from '../hooks/useTitle.js'
import { money } from '../lib/booking.js'
import { causewayAt, metres, percent, tideDay } from '../lib/tide.js'
import { dayKey, formatTime } from '../lib/time.js'

const FEATURED = ['lookout', 'saltpan', 'oyster-shed'].map((s) => bySlug[s])

export default function Home() {
  useTitle('')
  const now = useNow()
  const today = tideDay(dayKey(now))
  const state = causewayAt(now)
  const status = describe(now)

  return (
    <>
      <section className="hero">
        <Waves
          className="hero__waves"
          lineColor="#7fc4bb"
          accentColor="#f2c46d"
          rotation={90}
          spacing={16}
          amplitude={22}
          speed={0.35}
          twist={0.6}
          mouseStrength={0.45}
          clickRipple={false}
          fade={0.5}
          opacity={0.32}
        />
        <div className="hero__inner">
          <div className="hero__copy">
            <p className="hero__kicker">A seven-room inn on a tidal island</p>
            <h1>Twice a day, the sea closes the road.</h1>
            <p className="hero__lede">
              Withyreach stands on a low island off the Essex coast. You drive over on a Roman causeway while the
              tide is out. When it comes back in, the island and the evening are yours.
            </p>
            <div className="hero__actions">
              <Link className="button button--light" to="/book">Book a room</Link>
              <Link className="button button--ghost" to="/tides">Tide times</Link>
            </div>
          </div>
          <aside className="gauge-card" aria-labelledby="gauge-title">
            <h2 id="gauge-title" className="gauge-card__title">At the causeway now</h2>
            <div className="gauge-card__body">
              <SloshGauge
                value={Math.round(percent(state.height))}
                showValue={false}
                ticks={6}
                width={74}
                height={168}
                radius={18}
                liquidColor="#7fc4bb"
                glassColor="#14373d"
                ariaLabel="Water level at the causeway"
                valueText={`${metres(state.height)} above chart datum`}
              />
              <div>
                <p className="gauge-card__height">{metres(state.height)}</p>
                <p className="gauge-card__trend">{state.rising ? 'and rising' : 'and falling'}</p>
                <p className={`gauge-card__state${status.open ? ' gauge-card__state--open' : ''}`}>{status.head}</p>
                <p className="gauge-card__sub">{status.sub}</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="band" aria-labelledby="today-title">
        <div className="wrap">
          <div className="band__head">
            <h2 id="today-title">The causeway today</h2>
            <Link to="/tides">Two weeks of crossings</Link>
          </div>
          <TideCurve day={today} now={now} compact />
          <ul className="crossings">
            {today.windows.length ? today.windows.map((w) => (
              <li key={w.opens} className={w.short ? 'crossings__item crossings__item--short' : 'crossings__item'}>
                <span className="crossings__time">{formatTime(w.opens)}–{formatTime(w.closes)}</span>
                {w.short ? 'Too short to cross: the boat runs' : 'Clear to cross'}
              </li>
            )) : <li className="crossings__item">No clear crossing today. The boat runs at every high water.</li>}
          </ul>
        </div>
      </section>

      <section className="wrap section" aria-labelledby="rooms-title">
        <div className="band__head">
          <h2 id="rooms-title">Three of the seven rooms</h2>
          <Link to="/rooms">See every room</Link>
        </div>
        <ul className="cards">
          {FEATURED.map((r) => (
            <li key={r.slug} className="card">
              <RoomView room={r} at={now} />
              <h3 className="card__title"><Link to={`/rooms/${r.slug}`}>{r.name}</Link></h3>
              <p>{r.blurb}</p>
              <p className="card__meta">From {money(r.price.weekday)} a night · sleeps {r.sleeps}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap section how" aria-labelledby="how-title">
        <h2 id="how-title">How the island works</h2>
        <ol className="how__list">
          <li>
            <h3>Cross when it is clear</h3>
            <p>The road is clear for a few hours around most low waters. Every booking shows the crossing for your arrival day.</p>
          </li>
          <li>
            <h3>Or come by boat</h3>
            <p>On the few days the tide never drops far enough, or if you are late, our boat meets you at the hard on the mainland.</p>
          </li>
          <li>
            <h3>Then stay put</h3>
            <p>Once the water is back over the road, nobody arrives and nobody leaves. Supper is at eight.</p>
          </li>
        </ol>
      </section>
    </>
  )
}
