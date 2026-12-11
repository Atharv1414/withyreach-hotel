import { Link, useSearchParams } from 'react-router-dom'
import RoomView from '../components/RoomView.jsx'
import { rooms, VIEWS } from '../data/rooms.js'
import useNow from '../hooks/useNow.js'
import useTitle from '../hooks/useTitle.js'
import { money } from '../lib/booking.js'

/** Filters live in the address, so a filtered list can be shared and survives a reload. */
export function filterRooms(list, params) {
  const guests = Number(params.get('guests')) || 1
  const view = params.get('view')
  return list.filter((r) =>
    r.sleeps >= guests &&
    (!VIEWS[view] || r.faces === view) &&
    (params.get('dog') !== '1' || r.dog) &&
    (params.get('stepfree') !== '1' || r.stepFree))
}

export default function Rooms() {
  useTitle('Rooms')
  const now = useNow()
  const [params, setParams] = useSearchParams()
  const shown = filterRooms(rooms, params)

  const set = (name, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next, { replace: true })
  }

  return (
    <div className="wrap page">
      <h1>Rooms</h1>
      <p className="page__lede">Seven rooms, each facing the water one way or another. The views below are drawn for the tide right now.</p>

      <form className="filters" aria-label="Filter rooms" onSubmit={(e) => e.preventDefault()}>
        <label className="field">
          <span className="field__label">Guests</span>
          <select value={params.get('guests') ?? ''} onChange={(e) => set('guests', e.target.value)}>
            <option value="">Any</option>
            <option value="2">2 or more</option>
            <option value="3">3 or more</option>
            <option value="4">4</option>
          </select>
        </label>
        <label className="field">
          <span className="field__label">View</span>
          <select value={VIEWS[params.get('view')] ? params.get('view') : ''} onChange={(e) => set('view', e.target.value)}>
            <option value="">Any</option>
            {Object.entries(VIEWS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={params.get('dog') === '1'} onChange={(e) => set('dog', e.target.checked ? '1' : '')} />
          Dogs welcome
        </label>
        <label className="check">
          <input type="checkbox" checked={params.get('stepfree') === '1'} onChange={(e) => set('stepfree', e.target.checked ? '1' : '')} />
          Step-free
        </label>
      </form>

      <p className="filters__count" role="status">{shown.length === 1 ? '1 room' : `${shown.length} rooms`}</p>
      {shown.length ? (
        <ul className="cards">
          {shown.map((r) => (
            <li key={r.slug} className="card">
              <RoomView room={r} at={now} />
              <h2 className="card__title"><Link to={`/rooms/${r.slug}`}>{r.name}</Link></h2>
              <p className="card__facts">{VIEWS[r.faces]} · sleeps {r.sleeps} · {r.size} m²</p>
              <p>{r.blurb}</p>
              <p className="card__meta">
                {money(r.price.weekday)} weeknights, {money(r.price.weekend)} Friday and Saturday
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">
          No room matches all of those. <Link to="/rooms">Clear the filters</Link>
        </p>
      )}
    </div>
  )
}
