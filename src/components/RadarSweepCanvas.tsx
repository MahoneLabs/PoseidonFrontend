import { useEffect, useRef } from 'react'
import { useLandingStore } from '../state/useLandingStore'
import { getCssTokenColor } from '../scenes/waveMath'

/**
 * Subtle animated maritime radar range-rings & rotating sweep canvas
 * used behind the dark Detection Rules section.
 */
export function RadarSweepCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const ringColor = getCssTokenColor('--blue-300', 'rgb(140, 196, 255)')
    const sweepColor = getCssTokenColor('--blue-500', 'rgb(30, 144, 255)')

    let width = 0
    let height = 0
    let rafId = 0
    let isVisible = true
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? true
      },
      { threshold: 0.05 }
    )
    observer.observe(canvas)

    const startTime = performance.now()

    const render = (now: number) => {
      rafId = requestAnimationFrame(render)
      if (!isVisible) return

      const elapsed = reducedMotion ? 0.8 : (now - startTime) / 1000
      ctx.clearRect(0, 0, width, height)

      const cx = width * 0.82
      const cy = height * 0.5
      const maxR = Math.max(width, height) * 0.62

      // Concentric nautical range rings
      ctx.save()
      ctx.strokeStyle = ringColor
      ctx.lineWidth = 1
      for (let i = 1; i <= 4; i++) {
        ctx.globalAlpha = 0.08
        ctx.beginPath()
        ctx.arc(cx, cy, (maxR / 4) * i, 0, Math.PI * 2)
        ctx.stroke()
      }

      // Crosshair axes
      ctx.globalAlpha = 0.06
      ctx.beginPath()
      ctx.moveTo(cx - maxR, cy)
      ctx.lineTo(cx + maxR, cy)
      ctx.moveTo(cx, cy - maxR)
      ctx.lineTo(cx, cy + maxR)
      ctx.stroke()

      // Rotating radar sweep line
      if (!reducedMotion) {
        const angle = elapsed * 0.42
        ctx.strokeStyle = sweepColor
        ctx.globalAlpha = 0.28
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR)
        ctx.stroke()
      }
      ctx.restore()
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [reducedMotion])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}
