import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import App from '../src/App.jsx'
import Calendar from '../src/components/Calendar.jsx'
import { bySlug } from '../src/data/rooms.js'
import { isTaken, nights } from '../src/lib/booking.js'
import { addDays, formatLongDay } from '../src/lib/time.js'

// Noon on Wednesday 12 May 2027, London.
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-05-12T11:00:00Z'))
})
afterAll(() => vi.useRealTimers())

const at = (path) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)

describe('pages', () => {
  it('shows the causeway on the home page, in words as well as on the gauge', () => {
    at('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Twice a day, the sea closes the road.')
    const gauge = screen.getByRole('meter', { name: 'Water level at the causeway' })
    expect(gauge).toHaveAttribute('aria-valuetext', expect.stringMatching(/^\d\.\d m above chart datum$/))
    expect(screen.getAllByText(/^Causeway (clear until|under water)/).length).toBeGreaterThan(0)
    expect(screen.getByRole('img', { name: /Tide on Wednesday 12 May/ })).toBeInTheDocument()
  })

  it('filters rooms from the address', () => {
    at('/rooms?dog=1&stepfree=1')
    expect(screen.getByRole('status')).toHaveTextContent('1 room')
    expect(screen.getByRole('link', { name: "Ferryman's Cottage" })).toBeInTheDocument()
  })

  it('updates the address when a filter changes', async () => {
    const user = userEvent.setup()
    at('/rooms')
    expect(screen.getByRole('status')).toHaveTextContent('7 rooms')
    await user.selectOptions(screen.getByLabelText('Guests'), '3')
    expect(screen.getByRole('status')).toHaveTextContent('2 rooms')
    await user.click(screen.getByLabelText('Step-free'))
    expect(screen.getByRole('status')).toHaveTextContent('1 room')
  })

  it('says when no room fits and offers a way back', () => {
    at('/rooms?guests=4&view=sea')
    expect(screen.getByText(/No room matches/)).toBeInTheDocument()
  })

  it('draws a room with the view labelled and the next fortnight listed', () => {
    at('/rooms/oyster-shed')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('The Oyster Shed')
    expect(screen.getByRole('img', { name: /The view from The Oyster Shed/ })).toBeInTheDocument()
    expect(screen.getAllByText(/^(Free|Taken)$/)).toHaveLength(14)
    expect(screen.getByRole('link', { name: 'Book The Oyster Shed' })).toHaveAttribute('href', '/book?room=oyster-shed')
  })

  it('shows the not-found page for an unknown room or address', () => {
    at('/rooms/the-attic')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('That page is under water')
  })
})

describe('tide planner', () => {
  it('answers for the time on the slider and moves with the keyboard', () => {
    at('/tides?day=2027-05-14')
    const slider = screen.getByRole('slider', { name: 'Time you reach the causeway' })
    expect(slider).toHaveAttribute('aria-valuetext', '09:00')
    expect(screen.getByText('At 09:00 the road is clear.')).toBeInTheDocument()
    expect(screen.getByText(/stays clear until 10:00, 1 h from then/)).toBeInTheDocument()
    fireEvent.keyDown(slider, { key: 'Home' })
    expect(slider).toHaveAttribute('aria-valuetext', '00:00')
    expect(screen.getByText(/At 00:00 the road is under water/)).toBeInTheDocument()
    expect(screen.getByText(/Next clear from 06:45/)).toBeInTheDocument()
  })

  it('lists two weeks and ignores a day outside them', () => {
    at('/tides?day=2030-01-01')
    expect(screen.getByRole('heading', { level: 2, name: 'Wednesday 12 May' })).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(15)
  })
})

describe('calendar', () => {
  it('moves by day, week, month and to the ends of the week', () => {
    render(<Calendar today="2027-05-12" from={null} to={null} blocked={() => ''} onPick={() => {}} />)
    const day = (n) => screen.getByRole('button', { name: new RegExp(`^${n}`) })
    const start = day('Wednesday 12 May')
    expect(start).toHaveAttribute('tabindex', '0')
    start.focus()
    fireEvent.keyDown(start, { key: 'ArrowRight' })
    expect(day('Thursday 13 May')).toHaveFocus()
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' })
    expect(day('Thursday 20 May')).toHaveFocus()
    fireEvent.keyDown(document.activeElement, { key: 'Home' })
    expect(day('Monday 17 May')).toHaveFocus()
    fireEvent.keyDown(document.activeElement, { key: 'PageDown' })
    expect(screen.getByText('June 2027')).toBeInTheDocument()
    expect(day('Thursday 17 June')).toHaveFocus()
  })

  it('will not move before today, and marks blocked days without hiding them', () => {
    const onPick = vi.fn()
    render(<Calendar today="2027-05-12" from={null} to={null} blocked={(k) => (k === '2027-05-14' ? 'taken' : '')} onPick={onPick} />)
    const start = screen.getByRole('button', { name: /^Wednesday 12 May/ })
    start.focus()
    fireEvent.keyDown(start, { key: 'ArrowUp' })
    expect(start).toHaveFocus()
    const taken = screen.getByRole('button', { name: 'Friday 14 May, taken' })
    expect(taken).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(taken)
    expect(onPick).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Monday 10 May, in the past' })).toHaveAttribute('aria-disabled', 'true')
  })
})

describe('booking', () => {
  it('books a room from dates to confirmation, checking details on the way', async () => {
    const user = userEvent.setup()
    const room = bySlug.mudlark
    let from = '2027-05-17'
    while (nights(from, addDays(from, 2)).some((k) => isTaken(room, k))) from = addDays(from, 1)
    at('/book?room=mudlark')

    expect(screen.getByRole('heading', { name: 'When would you like Mudlark?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: new RegExp(`^${formatLongDay(from)}`) }))
    if (from.slice(5, 7) !== addDays(from, 2).slice(5, 7)) await user.click(screen.getByRole('button', { name: 'Next month' }))
    await user.click(screen.getByRole('button', { name: new RegExp(`^${formatLongDay(addDays(from, 2))}`) }))
    expect(screen.getByText(/: 2 nights\.$/)).toHaveAttribute('role', 'status')
    await user.click(screen.getByRole('button', { name: 'Choose your crossing' }))

    expect(screen.getByRole('heading', { level: 2, name: /How you will cross on/ })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Your details' })).toBeDisabled()
    await user.click(screen.getByLabelText(/Come by boat/))
    await user.click(screen.getByLabelText(/A dog/))
    expect(within(screen.getByRole('table', { name: 'Price' })).getByText('£20')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Your details' }))

    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))
    expect(screen.getByLabelText('Name')).toHaveFocus()
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter the name the booking is for.')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Name'), 'Ada Moss')
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Booked: WR-[2-9A-Z]{6}$/)
    expect(screen.getByText('By boat from the mainland hard')).toBeInTheDocument()
    expect(screen.getByText(/Nothing was booked, sent or charged/)).toBeInTheDocument()
  })

  it('keeps a half-finished booking in the tab, but drops dates that have passed', () => {
    sessionStorage.setItem('withyreach-booking', JSON.stringify({ step: 2, from: '2027-05-01', to: '2027-05-03', room: 'curlew', guests: 2 }))
    at('/book')
    expect(screen.getByRole('heading', { level: 2, name: 'When are you coming?' })).toBeInTheDocument()
  })
})
