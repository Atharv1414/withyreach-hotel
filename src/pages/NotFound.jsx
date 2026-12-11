import { Link } from 'react-router-dom'
import useTitle from '../hooks/useTitle.js'

export default function NotFound() {
  useTitle('Not found')
  return (
    <div className="wrap page not-found">
      <h1>That page is under water</h1>
      <p className="page__lede">There is nothing at this address. It may have been moved, or the link may be wrong.</p>
      <p>
        <Link className="button" to="/">Back to the island</Link>
      </p>
    </div>
  )
}
