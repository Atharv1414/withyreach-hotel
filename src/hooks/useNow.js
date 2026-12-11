import { useEffect, useState } from 'react'

/** The current instant, refreshed every `every` milliseconds while the page is open. */
export default function useNow(every = 30_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), every)
    return () => clearInterval(id)
  }, [every])
  return now
}
