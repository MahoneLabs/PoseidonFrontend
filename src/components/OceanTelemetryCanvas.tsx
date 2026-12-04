import { useEffect, useRef } from 'react'
import { useLandingStore } from '../state/useLandingStore'
import { getCssTokenColor } from '../scenes/waveMath'

interface OceanTelemetryCanvasProps {
  /** 'hero' draws curved shipping lanes, beacons & drifting ocean particles; 'cta' draws calm orbital arcs & particles */
  variant?: 'hero' | 'cta'
}

interface Particle {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  alpha: number
}

interface LaneArc {
  p0: [number, number]
  p1: [number, number]
  p2: [number, number]
  speed: number
  offset: number
  dashed?: boolean
}

/**
 * Lightweight 60fps 2D Canvas overlay inspired by usedrova.app's orbital arcs & particle field:
 * - Renders subtle drifting maritime telemetry particles
 * - Draws curved shipping lanes across the ocean with gliding signal pulses
 * - Pulses sonar beacon rings at offshore waypoints
 * - Pauses automatically when scrolled off-screen via IntersectionObserver
 */
export function OceanTelemetryCanvas({ variant = 'hero' }: OceanTelemetryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const accentColor = getCssTokenColor('--blue-300', 'rgb(140, 196, 255)')
    const trackColor = getCssTokenColor('--blue-500', 'rgb(30, 144, 255)')
    const amberColor = getCssTokenColor('--event-ais-gap', 'rgb(245, 158, 11)')
    const whiteColor = getCssTokenColor('--white', 'rgb(255, 255, 255)')

    let width = 0
    let height = 0
    let rafId = 0
    let isVisible = true
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const particles: Particle[] = []
    const particleCount = variant === 'hero' ? 46 : 32

    const initParticles = () => {
      particles.length = 0
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.5 + 0.6,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.16,
          alpha: Math.random() * 0.45 + 0.12,
        })
      }
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      initParticles()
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

    // Normalized quadratic Bezier shipping lanes (concentrated on right 65% in hero)
    const lanes: LaneArc[] =
      variant === 'hero'
        ? [
            { p0: [0.36, 0.88], p1: [0.58, 0.52], p2: [0.94, 0.28], speed: 0.09, offset: 0.1 },
            { p0: [0.48, 0.95], p1: [0.72, 0.66], p2: [0.98, 0.48], speed: 0.065, offset: 0.55, dashed: true },
            { p0: [0.28, 0.64], p1: [0.56, 0.36], p2: [0.88, 0.18], speed: 0.075, offset: 0.35 },
          ]
        : [
            { p0: [0.08, 0.78], p1: [0.48, 0.28], p2: [0.92, 0.68], speed: 0.06, offset: 0.2 },
            { p0: [0.16, 0.32], p1: [0.52, 0.75], p2: [0.88, 0.26], speed: 0.05, offset: 0.65 },
          ]

    const beacons: [number, number][] =
      variant === 'hero'
        ? [
            [0.64, 0.56],
            [0.79, 0.41],
            [0.52, 0.72],
          ]
        : [
            [0.24, 0.54],
            [0.76, 0.46],
          ]

    const quadPoint = (
      p0: [number, number],
      p1: [number, number],
      p2: [number, number],
      t: number
    ): [number, number] => {
      const mt = 1 - t
      const x = (mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0]) * width
      const y = (mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]) * height
      return [x, y]
    }

    let startTime = performance.now()

    const render = (now: number) => {
      rafId = requestAnimationFrame(render)
      if (!isVisible) return

      const elapsed = reducedMotion ? 2.5 : (now - startTime) / 1000
      ctx.clearRect(0, 0, width, height)

      // 1. Subtle drifting ocean telemetry particles
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i]
        if (!reducedMotion) {
          pt.x += pt.vx
          pt.y += pt.vy
          if (pt.x < 0) pt.x = width
          if (pt.x > width) pt.x = 0
          if (pt.y < 0) pt.y = height
          if (pt.y > height) pt.y = 0
        }
        ctx.save()
        ctx.globalAlpha = pt.alpha
        ctx.fillStyle = accentColor
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // 2. Curved maritime shipping lanes + gliding AIS signal pulses
      for (let i = 0; i < lanes.length; i++) {
        const lane = lanes[i]
        ctx.save()
        ctx.strokeStyle = lane.dashed ? amberColor : trackColor
        ctx.globalAlpha = lane.dashed ? 0.42 : 0.26
        ctx.lineWidth = lane.dashed ? 1.6 : 1.2
        if (lane.dashed) {
          ctx.setLineDash([6, 5])
          ctx.lineDashOffset = -elapsed * 14
        }
        ctx.beginPath()
        ctx.moveTo(lane.p0[0] * width, lane.p0[1] * height)
        ctx.quadraticCurveTo(
          lane.p1[0] * width,
          lane.p1[1] * height,
          lane.p2[0] * width,
          lane.p2[1] * height
        )
        ctx.stroke()
        ctx.restore()

        // Gliding pulse dot along the curve
        const t = (elapsed * lane.speed + lane.offset) % 1
        const [px, py] = quadPoint(lane.p0, lane.p1, lane.p2, t)

        ctx.save()
        ctx.fillStyle = lane.dashed ? amberColor : whiteColor
        ctx.globalAlpha = 0.88
        ctx.beginPath()
        ctx.arc(px, py, 2.8, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = lane.dashed ? amberColor : accentColor
        ctx.globalAlpha = 0.35
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(px, py, 7.5, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      // 3. Pulsing offshore sonar beacons
      for (let i = 0; i < beacons.length; i++) {
        const [bxNorm, byNorm] = beacons[i]
        const bx = bxNorm * width
        const by = byNorm * height
        const pulse = ((elapsed * 0.55 + i * 0.33) % 1)

        ctx.save()
        ctx.fillStyle = i === 0 ? amberColor : accentColor
        ctx.globalAlpha = 0.85
        ctx.beginPath()
        ctx.arc(bx, by, 3, 0, Math.PI * 2)
        ctx.fill()

        if (!reducedMotion) {
          ctx.strokeStyle = i === 0 ? amberColor : accentColor
          ctx.globalAlpha = (1 - pulse) * 0.5
          ctx.lineWidth = 1.4
          ctx.beginPath()
          ctx.arc(bx, by, 4 + pulse * 26, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.restore()
      }
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [reducedMotion, variant])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}
