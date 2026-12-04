import { useEffect } from 'react'
import { useLandingStore } from '../state/useLandingStore'

/**
 * Tracks OS-level prefers-reduced-motion media query and syncs it to Zustand.
 */
export function useReducedMotion(): boolean {
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const setReducedMotion = useLandingStore((s) => s.setReducedMotion)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)

    const onChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [setReducedMotion])

  return reducedMotion
}
