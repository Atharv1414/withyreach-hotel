import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div>
          <p className="footer__name">Withyreach</p>
          <p>The Island, Withy Sands, off the Essex coast</p>
          <p>Seven rooms, one causeway, two tides a day.</p>
        </div>
        <nav aria-label="Footer">
          <Link to="/rooms">Rooms</Link>
          <Link to="/tides">Tide times</Link>
          <Link to="/book">Book a room</Link>
        </nav>
        <p className="footer__note">
          Withyreach is invented, and nothing here is booked or paid for. The tide times come from a made-up model:
          never use them to cross a real causeway. <a href="https://github.com/Atharv1414/withyreach-hotel">Source code</a>
        </p>
      </div>
    </footer>
  )
}
