import { useEffect } from 'react'

export default function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Withyreach` : 'Withyreach, an inn on a tidal island'
  }, [title])
}
