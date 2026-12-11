import { Link, NavLink } from 'react-router-dom'
import CausewayStatus from './CausewayStatus.jsx'
import Mark from './Mark.jsx'

export default function Header() {
  return (
    <header className="header">
      <div className="header__inner">
        <Link className="header__brand" to="/">
          <Mark />
          <span>Withyreach</span>
        </Link>
        <nav className="header__nav" aria-label="Main">
          <NavLink to="/rooms">Rooms</NavLink>
          <NavLink to="/tides">Tides</NavLink>
          <NavLink to="/book" className="header__book">Book</NavLink>
        </nav>
        <CausewayStatus />
      </div>
    </header>
  )
}
