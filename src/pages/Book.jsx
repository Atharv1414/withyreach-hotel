import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Calendar from '../components/Calendar.jsx'
import RoomView from '../components/RoomView.jsx'
import Steps from '../components/Steps.jsx'
import TideCurve from '../components/TideCurve.jsx'
import { bySlug, rooms, VIEWS } from '../data/rooms.js'
import useNow from '../hooks/useNow.js'
import useSessionState from '../hooks/useSessionState.js'
import useTitle from '../hooks/useTitle.js'
import {
  anyFree, arrivalCrossings, bookable, BOOK_AHEAD, departureCrossing, extrasFor, guestErrors, isTaken, MAX_GUESTS,
  MAX_NIGHTS, money, nights, quote, reference, roomsFor, stayProblem,
} from '../lib/booking.js'
import { tideDay } from '../lib/tide.js'
import { dayKey, daysBetween, formatLongDay, formatSpan, formatTime, midnight, weekday } from '../lib/time.js'

const STEPS = ['Dates', 'Room', 'Crossing', 'Your details']
const BLANK = { step: 0, from: null, to: null, guests: 2, room: null, crossing: null, extras: [], name: '', email: '', phone: '', notes: '', done: null }

export default function Book() {
  useTitle('Book a room')
  const today = dayKey(useNow(60_000))
  const [params] = useSearchParams()
  const [draft, setDraft] = useSessionState('withyreach-booking', BLANK)
  const [errors, setErrors] = useState({})
  const heading = useRef(null)
  const moved = useRef(false)
  const wanted = bySlug[params.get('room')] ?? null

  // A room in the address wins over the draft; a draft with dates that have passed starts again.
  const [checked, setChecked] = useState(false)
  useEffect(() => {
    if (checked) return
    setChecked(true)
    setDraft((d) => {
      let next = d
      if (next.from && (!bookable(next.from, today) || stayProblem(null, next.from, next.to, today))) next = { ...BLANK, guests: next.guests }
      if (wanted && next.room !== wanted.slug && !next.done) next = { ...next, room: wanted.slug, step: 0 }
      return next
    })
  }, [checked, setDraft, today, wanted])

  // Moving between steps replaces the content, so focus goes to the new step's heading.
  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    heading.current?.focus()
  }, [draft.step, draft.done])

  const room = bySlug[draft.room] ?? null
  const update = (patch) => {
    if ('step' in patch || 'done' in patch) moved.current = true
    setDraft((d) => ({ ...d, ...patch }))
  }
  const go = (step) => update({ step })

  if (draft.done) return <Booked draft={draft} heading={heading} onAgain={() => update({ ...BLANK })} />

  return (
    <div className="wrap page book">
      <h1>Book a room</h1>
      <Steps steps={STEPS} current={draft.step} onGo={go} />
      <div className="book__body">
        <div className="book__main">
          {draft.step === 0 && <Dates draft={draft} room={room} today={today} update={update} heading={heading} />}
          {draft.step === 1 && <Rooms draft={draft} today={today} update={update} heading={heading} wanted={wanted} />}
          {draft.step === 2 && <Crossing draft={draft} room={room} update={update} heading={heading} />}
          {draft.step === 3 && (
            <Details
              draft={draft}
              errors={errors}
              update={update}
              heading={heading}
              onSubmit={() => {
                const found = guestErrors(draft)
                setErrors(found)
                if (Object.keys(found).length) {
                  document.getElementById(`guest-${Object.keys(found)[0]}`)?.focus()
                  return
                }
                update({ done: { ref: reference(draft), at: Date.now() } })
              }}
            />
          )}
        </div>
        {room && draft.from && draft.to && draft.step > 0 && <Summary draft={draft} room={room} />}
      </div>
    </div>
  )
}

function Dates({ draft, room, today, update, heading }) {
  const { from, to, guests } = draft
  const choosingEnd = from && !to
  const fits = (key) => (room ? room.sleeps >= guests && !isTaken(room, key) : anyFree(rooms, key, guests))
  const blocked = (key) => {
    if (choosingEnd && daysBetween(from, key) > 0) {
      const stay = nights(from, key)
      if (stay.length > MAX_NIGHTS) return `more than ${MAX_NIGHTS} nights`
      if (!stay.every((k) => fits(k))) return 'a night in between is taken'
      if (!room && !rooms.some((r) => r.sleeps >= guests && stay.every((k) => !isTaken(r, k)))) return 'no one room is free every night'
      if (stay.length === 1 && weekday(from) === 6) return 'Saturday needs two nights'
      return ''
    }
    if (daysBetween(today, key) > BOOK_AHEAD) return 'too far ahead'
    return fits(key) ? '' : room ? 'taken' : 'full'
  }
  const pick = (key) => {
    if (!from || to || daysBetween(from, key) <= 0) update({ from: key, to: null })
    else update({ to: key })
  }
  let problem = null
  if (from && to) {
    if (room && guests > room.sleeps) problem = `${room.name} sleeps ${room.sleeps}.`
    else problem = stayProblem(room, from, to, today) ?? (room || roomsFor(rooms, from, to, guests, today).length ? null : 'No room is free for all of those nights.')
  }

  return (
    <section aria-labelledby="step-title">
      <h2 id="step-title" ref={heading} tabIndex={-1}>{room ? `When would you like ${room.name}?` : 'When are you coming?'}</h2>
      {room && (
        <p className="book__note">
          Showing nights {room.name} is free. <button type="button" className="link" onClick={() => update({ room: null })}>Any room</button>
        </p>
      )}
      <div className="field field--inline">
        <span className="field__label" id="guests-label">Guests</span>
        <div className="counter" role="group" aria-labelledby="guests-label">
          <button type="button" aria-label="One guest fewer" disabled={guests <= 1} onClick={() => update({ guests: guests - 1, to: null })}>−</button>
          <output aria-live="polite">{guests}</output>
          <button type="button" aria-label="One guest more" disabled={guests >= (room?.sleeps ?? MAX_GUESTS)} onClick={() => update({ guests: guests + 1, to: null })}>+</button>
        </div>
      </div>
      <p className="book__hint" id="calendar-hint">
        {choosingEnd ? `Arriving ${formatLongDay(from)}. Now choose the day you leave.` : 'Choose the day you arrive.'}
      </p>
      <Calendar today={today} from={from} to={to} blocked={blocked} onPick={pick} />
      {from && to && (
        <p className={problem ? 'book__problem' : 'book__chosen'} role="status">
          {problem ?? `${formatLongDay(from)} to ${formatLongDay(to)}: ${nights(from, to).length} ${nights(from, to).length === 1 ? 'night' : 'nights'}.`}
        </p>
      )}
      <div className="book__actions">
        <button type="button" className="button" disabled={!from || !to || Boolean(problem)} onClick={() => update({ step: room ? 2 : 1, crossing: null })}>
          {room ? 'Choose your crossing' : 'See rooms'}
        </button>
      </div>
    </section>
  )
}

function Rooms({ draft, today, update, heading, wanted }) {
  const open = roomsFor(rooms, draft.from, draft.to, draft.guests, today)
  const missing = wanted && !open.some((o) => o.room.slug === wanted.slug)
  return (
    <section aria-labelledby="step-title">
      <h2 id="step-title" ref={heading} tabIndex={-1}>Choose a room</h2>
      {missing && <p className="book__problem">{wanted.name} is not free for all of those nights, or sleeps fewer than {draft.guests}. These rooms are.</p>}
      <fieldset className="choices">
        <legend className="visually-hidden">Rooms free from {formatLongDay(draft.from)} to {formatLongDay(draft.to)}</legend>
        {open.map(({ room, total }) => (
          <label key={room.slug} className="choice choice--room">
            <input type="radio" name="room" value={room.slug} checked={draft.room === room.slug} onChange={() => update({ room: room.slug, extras: [] })} />
            <RoomView room={room} at={midnight(draft.from) + 15 * 3_600_000} />
            <span className="choice__text">
              <span className="choice__title">{room.name}</span>
              <span>{VIEWS[room.faces]} · sleeps {room.sleeps}{room.stepFree ? ' · step-free' : ''}{room.dog ? ' · dogs welcome' : ''}</span>
            </span>
            <span className="choice__price">{money(total)}</span>
          </label>
        ))}
      </fieldset>
      <div className="book__actions">
        <button type="button" className="button button--quiet" onClick={() => update({ step: 0 })}>Back</button>
        <button type="button" className="button" disabled={!open.some((o) => o.room.slug === draft.room)} onClick={() => update({ step: 2, crossing: null })}>
          Choose your crossing
        </button>
      </div>
    </section>
  )
}

function Crossing({ draft, room, update, heading }) {
  const options = arrivalCrossings(draft.from)
  const leave = departureCrossing(draft.to)
  const extras = extrasFor(room)
  const toggle = (id) => update({ extras: draft.extras.includes(id) ? draft.extras.filter((x) => x !== id) : [...draft.extras, id] })
  return (
    <section aria-labelledby="step-title">
      <h2 id="step-title" ref={heading} tabIndex={-1}>How you will cross on {formatLongDay(draft.from)}</h2>
      <TideCurve day={tideDay(draft.from)} compact />
      <fieldset className="choices">
        <legend>Arrival</legend>
        {options.map((w) => (
          <label key={w.opens} className="choice">
            <input type="radio" name="crossing" value={w.opens} checked={draft.crossing === w.opens} onChange={() => update({ crossing: w.opens })} />
            <span className="choice__text">
              <span className="choice__title">Drive over, {formatTime(w.opens)} to {formatTime(w.closes)}</span>
              <span>The road is clear for {formatSpan(w.length)}. Rooms are ready from 14:00.</span>
            </span>
          </label>
        ))}
        <label className="choice">
          <input type="radio" name="crossing" value="boat" checked={draft.crossing === 'boat'} onChange={() => update({ crossing: 'boat' })} />
          <span className="choice__text">
            <span className="choice__title">Come by boat</span>
            <span>{options.length ? 'If you cannot make the crossing, we meet you at the mainland hard. No charge.' : 'The road does not clear in the afternoon that day, so our boat meets you at the mainland hard. No charge.'}</span>
          </span>
        </label>
      </fieldset>
      <p className="book__note">
        Leaving on {formatLongDay(draft.to)}:{' '}
        {leave ? `the road is clear ${formatTime(leave.opens)} to ${formatTime(leave.closes)}.` : 'the road is not clear in the morning, so the boat takes you back.'}
      </p>
      {extras.length > 0 && (
        <fieldset className="choices">
          <legend>Anything else?</legend>
          {extras.map((x) => (
            <label key={x.id} className="choice choice--check">
              <input type="checkbox" checked={draft.extras.includes(x.id)} onChange={() => toggle(x.id)} />
              <span className="choice__text">
                <span className="choice__title">{x.name}</span>
                <span>{money(x.price)} {x.per === 'guest' ? 'per guest' : 'per stay'}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="book__actions">
        <button type="button" className="button button--quiet" onClick={() => update({ step: 1 })}>Back</button>
        <button type="button" className="button" disabled={draft.crossing == null} onClick={() => update({ step: 3 })}>Your details</button>
      </div>
    </section>
  )
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <label className="field__label" htmlFor={id}>{label}</label>
      {hint && <p className="field__hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field__error" id={`${id}-error`}>{error}</p>}
      {children}
    </div>
  )
}

function Details({ draft, errors, update, heading, onSubmit }) {
  const described = (name, hint) => [hint && `guest-${name}-hint`, errors[name] && `guest-${name}-error`].filter(Boolean).join(' ') || undefined
  return (
    <form
      noValidate
      aria-labelledby="step-title"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <h2 id="step-title" ref={heading} tabIndex={-1}>Your details</h2>
      <Field id="guest-name" label="Name" error={errors.name}>
        <input id="guest-name" autoComplete="name" value={draft.name} aria-invalid={Boolean(errors.name)} aria-describedby={described('name')} onChange={(e) => update({ name: e.target.value })} />
      </Field>
      <Field id="guest-email" label="Email" error={errors.email}>
        <input id="guest-email" type="email" autoComplete="email" value={draft.email} aria-invalid={Boolean(errors.email)} aria-describedby={described('email')} onChange={(e) => update({ email: e.target.value })} />
      </Field>
      <Field id="guest-phone" label="Phone (optional)" hint="For the boat, if the weather changes plans." error={errors.phone}>
        <input id="guest-phone" type="tel" autoComplete="tel" value={draft.phone} aria-invalid={Boolean(errors.phone)} aria-describedby={described('phone', true)} onChange={(e) => update({ phone: e.target.value })} />
      </Field>
      <Field id="guest-notes" label="Anything we should know (optional)">
        <textarea id="guest-notes" rows="3" maxLength={500} value={draft.notes} onChange={(e) => update({ notes: e.target.value })} />
      </Field>
      <div className="book__actions">
        <button type="button" className="button button--quiet" onClick={() => update({ step: 2 })}>Back</button>
        <button type="submit" className="button">Confirm booking</button>
      </div>
    </form>
  )
}

function crossingText(draft) {
  if (draft.crossing === 'boat' || draft.crossing == null) return 'By boat from the mainland hard'
  const w = arrivalCrossings(draft.from).find((x) => x.opens === draft.crossing)
  return w ? `Drive over between ${formatTime(w.opens)} and ${formatTime(w.closes)}` : 'By boat from the mainland hard'
}

function Summary({ draft, room }) {
  const q = quote(room, draft)
  return (
    <aside className="summary" aria-labelledby="summary-title">
      <h2 id="summary-title" className="summary__title">Your stay</h2>
      <p className="summary__room">{room.name}, {draft.guests} {draft.guests === 1 ? 'guest' : 'guests'}</p>
      <p>{formatLongDay(draft.from)} to {formatLongDay(draft.to)}</p>
      {draft.step >= 3 && <p>{crossingText(draft)}</p>}
      <table className="summary__lines" aria-label="Price">
        <tbody>
          {q.nights.map((n) => (
            <tr key={n.key}>
              <th scope="row">Night of {formatLongDay(n.key).split(' ').slice(0, 3).join(' ')}</th>
              <td>{money(n.price)}</td>
            </tr>
          ))}
          {q.extras.map((x) => (
            <tr key={x.id}>
              <th scope="row">{x.name}</th>
              <td>{money(x.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>{money(q.total)}</td>
          </tr>
        </tfoot>
      </table>
    </aside>
  )
}

function Booked({ draft, heading, onAgain }) {
  const room = bySlug[draft.room]
  const q = quote(room, draft)
  return (
    <div className="wrap page booked">
      <h1 ref={heading} tabIndex={-1}>Booked: {draft.done.ref}</h1>
      <p className="page__lede">
        {room.name} for {nights(draft.from, draft.to).length} {nights(draft.from, draft.to).length === 1 ? 'night' : 'nights'}, from {formatLongDay(draft.from)}. Total {money(q.total)}.
      </p>
      <dl className="facts">
        <div><dt>Arriving</dt><dd>{crossingText(draft)}</dd></div>
        <div><dt>Leaving</dt><dd>{formatLongDay(draft.to)}, by 11:00 or when the road clears</dd></div>
        <div><dt>Name</dt><dd>{draft.name}</dd></div>
        <div><dt>Email</dt><dd>{draft.email}</dd></div>
      </dl>
      <p className="notice">This is a demonstration. Nothing was booked, sent or charged, and nothing left this browser.</p>
      <div className="book__actions">
        <button type="button" className="button" onClick={onAgain}>Make another booking</button>
        <Link className="button button--quiet" to="/tides">Tide times</Link>
      </div>
    </div>
  )
}
