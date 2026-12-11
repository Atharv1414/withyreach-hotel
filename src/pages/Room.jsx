import { Link, useParams } from 'react-router-dom'
import RoomView from '../components/RoomView.jsx'
import { bySlug, VIEWS } from '../data/rooms.js'
import useNow from '../hooks/useNow.js'
import useTitle from '../hooks/useTitle.js'
import { isTaken, money } from '../lib/booking.js'
import { metres, height } from '../lib/tide.js'
import { addDays, dayKey, formatDay } from '../lib/time.js'
import NotFound from './NotFound.jsx'

export default function Room() {
  const { slug } = useParams()
  const room = bySlug[slug]
  useTitle(room?.name ?? 'Not found')
  const now = useNow()
  if (!room) return <NotFound />
  const today = dayKey(now)
  const fortnight = Array.from({ length: 14 }, (_, i) => addDays(today, i))

  return (
    <div className="wrap page room">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/rooms">Rooms</Link> <span aria-hidden="true">/</span> <span aria-current="page">{room.name}</span>
      </nav>
      <div className="room__top">
        <figure className="room__view">
          <RoomView room={room} at={now} label={`The view from ${room.name}: ${VIEWS[room.faces].toLowerCase()}, drawn for the tide now`} />
          <figcaption>The view now, with the water at {metres(height(now))}.</figcaption>
        </figure>
        <div className="room__copy">
          <h1>{room.name}</h1>
          <p className="page__lede">{room.blurb}</p>
          <dl className="facts">
            <div><dt>Sleeps</dt><dd>{room.sleeps}</dd></div>
            <div><dt>Beds</dt><dd>{room.beds}</dd></div>
            <div><dt>Where</dt><dd>{room.floor}</dd></div>
            <div><dt>Size</dt><dd>{room.size} m²</dd></div>
            <div><dt>View</dt><dd>{VIEWS[room.faces]}</dd></div>
            <div><dt>Dogs</dt><dd>{room.dog ? 'Welcome' : 'Not in this room'}</dd></div>
          </dl>
          <ul className="ticks">
            {room.features.map((f) => <li key={f}>{f}</li>)}
          </ul>
          <p className="room__price">
            <strong>{money(room.price.weekday)}</strong> Sunday to Thursday nights, <strong>{money(room.price.weekend)}</strong> Friday and Saturday
          </p>
          <Link className="button" to={`/book?room=${room.slug}`}>Book {room.name}</Link>
        </div>
      </div>

      <section className="section" aria-labelledby="free-title">
        <h2 id="free-title">The next two weeks</h2>
        <ul className="fortnight">
          {fortnight.map((k) => {
            const taken = isTaken(room, k)
            return (
              <li key={k} className={taken ? 'fortnight__night fortnight__night--taken' : 'fortnight__night'}>
                <span>{formatDay(k)}</span>
                <span>{taken ? 'Taken' : 'Free'}</span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
