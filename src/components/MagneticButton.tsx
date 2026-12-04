import { useRef, type ReactNode } from 'react'
import gsap from 'gsap'
import { useLandingStore } from '../state/useLandingStore'

interface MagneticButtonProps {
  children: ReactNode
  strength?: number
  className?: string
}

/**
 * Subtle magnetic pull toward the pointer on desktop.
 * Automatically disabled on touch viewports or when prefers-reduced-motion is set.
 */
export function MagneticButton({
  children,
  strength = 0.24,
  className = '',
}: MagneticButtonProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const isMobile = useLandingStore((s) => s.isMobile)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || isMobile || !wrapperRef.current) return
    const rect = wrapperRef.current.getBoundingClientRect()
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength
    gsap.to(wrapperRef.current, {
      x: dx,
      y: dy,
      duration: 0.3,
      ease: 'power2.out',
      overwrite: 'auto',
    })
  }

  const handleMouseLeave = () => {
    if (!wrapperRef.current) return
    gsap.to(wrapperRef.current, {
      x: 0,
      y: 0,
      duration: 0.45,
      ease: 'power3.out',
      overwrite: 'auto',
    })
  }

  return (
    <div
      ref={wrapperRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      data-magnetic="true"
      className={`inline-block ${className}`}
    >
      {children}
    </div>
  )
}
