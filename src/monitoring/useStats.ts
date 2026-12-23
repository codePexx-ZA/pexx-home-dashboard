import { useEffect, useState } from 'react'

export function useStats() {
  const [snap, setSnap] = useState<PexxStats | null>(null)
  const [snapLoading, setSnapLoading] = useState(Boolean(window.pexx?.getStats))

  useEffect(() => {
    const api = window.pexx
    if (!api?.getStats) return
    const scope = new AbortController()
    const pollState = { timer: 0 }

    async function poll(getStats: NonNullable<Window['pexx']>['getStats']) {
      try {
        const next = await getStats()
        if (!scope.signal.aborted) setSnap(next)
      } catch (error) {
        if (!scope.signal.aborted) {
          console.error('Could not read local monitoring cache', error)
          setSnap((previous) => previous && { ...previous, connected: false })
        }
      } finally {
        if (!scope.signal.aborted) {
          setSnapLoading(false)
          pollState.timer = window.setTimeout(() => { void poll(getStats) }, 5000)
        }
      }
    }

    void poll(api.getStats)
    return () => {
      scope.abort()
      window.clearTimeout(pollState.timer)
    }
  }, [])

  return { snap, snapLoading }
}
