import { useEffect, useState } from 'react'

/** State that survives a reload in the same tab. A broken or blocked store falls back to `initial`. */
export default function useSessionState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = sessionStorage.getItem(key)
      return saved ? { ...initial, ...JSON.parse(saved) } : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value))
    } catch {
      // private browsing can refuse storage; the booking still works, it just will not survive a reload
    }
  }, [key, value])
  return [value, setValue]
}
