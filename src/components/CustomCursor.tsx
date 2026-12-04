import { useEffect, useRef } from 'react'
import { useLandingStore } from '../state/useLandingStore'

/**
 * Subtle desktop-only custom cursor ring that expands over interactive controls.
 * Hidden on touch devices and when prefers-reduced-motion is active.
 */
export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const isMobile = useLandingStore((s) => s.isMobile)

  useEffect(() => {
    if (reducedMotion || isMobile) return
    const ring = ringRef.current
    if (!ring) return

    let targetX = -100
    let targetY = -100
    let currentX = -100
    let currentY = -100
    let rafId = 0
    let visible = false

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX
      targetY = e.clientY
      if (!visible) {
        visible = true
        ring.style.opacity = '1'
      }
      const target = e.target as HTMLElement | null
      const interactive = target?.closest('a, button, input, [role="button"], [data-magnetic]')
      ring.dataset.active = interactive ? 'true' : 'false'
    }

    const onLeave = () => {
      visible = false
      ring.style.opacity = '0'
    }

    const loop = () => {
      currentX += (targetX - currentX) * 0.18
      currentY += (targetY - currentY) * 0.18
      ring.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`
      rafId = requestAnimationFrame(loop)
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    rafId = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [reducedMotion, isMobile])

  if (reducedMotion || isMobile) return null

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-50 h-7 w-7 rounded-full border border-[var(--blue-500)]/60 opacity-0 transition-[width,height,background-color,border-color] duration-150 data-[active=true]:h-11 data-[active=true]:w-11 data-[active=true]:border-[var(--blue-500)] data-[active=true]:bg-[var(--blue-500-glow)]"
    />
  )
}
