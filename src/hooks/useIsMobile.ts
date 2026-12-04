import { useEffect } from 'react'
import { useLandingStore } from '../state/useLandingStore'

/**
 * Tracks mobile breakpoint (< 768px) and syncs it to Zustand.
 */
export function useIsMobile(): boolean {
  const isMobile = useLandingStore((s) => s.isMobile)
  const setIsMobile = useLandingStore((s) => s.setIsMobile)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    setIsMobile(mq.matches)

    const onChange = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [setIsMobile])

  return isMobile
}
