import { useCallback, useEffect, useState } from 'react'
import { findProblems, type EventEntry } from './agenda.ts'

/**
 * Loads events.json when the page opens, every minute after that, and when the
 * visitor returns to the tab. If a later load fails, the last good list stays up.
 */
export function useEvents(url: string) {
  const [events, setEvents] = useState<EventEntry[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      const response = await fetch(url, { cache: 'no-store' })
      if (!response.ok) throw new Error(`${url} answered ${response.status}`)
      const data = await response.json()
      const problems = findProblems(data)
      if (problems.length) throw new Error(problems.join('\n'))
      setEvents(data)
      setFailed(false)
    } catch (error) {
      console.warn('events.json could not be used:', error)
      setFailed(true)
    }
  }, [url])

  useEffect(() => {
    const onReturn = () => { if (!document.hidden) load() }
    load()
    const timer = setInterval(onReturn, 60_000)
    document.addEventListener('visibilitychange', onReturn)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onReturn)
    }
  }, [load])

  return { events, failed: failed && !events, retry: load }
}
