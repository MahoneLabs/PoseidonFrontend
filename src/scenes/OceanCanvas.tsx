import { useEffect, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Ocean } from './Ocean'
import { CargoShip, HERO_SHIPS } from './CargoShip'
import { AisOverlay } from './AisOverlay'
import { CameraRig } from './cameraRig'
import { scrollUniformRef, useLandingStore } from '../state/useLandingStore'

/**
 * Tracks whether the hero AIS overlay should be visible and controls the
 * timed "goes dark" moment (triggers within 1.8s of load, then loops calmly).
 */
function SceneContent({
  segments,
  shipCount,
  reducedMotion,
}: {
  segments: number
  shipCount: number
  reducedMotion: boolean
}) {
  const [isDarkPhase, setIsDarkPhase] = useState(reducedMotion)
  const [heroOverlayVisible, setHeroOverlayVisible] = useState(true)

  useEffect(() => {
    if (reducedMotion) {
      setIsDarkPhase(true)
      return
    }
    // Trigger the "goes dark" moment within 1.8s of load so the product story lands immediately
    const initialTimer = window.setTimeout(() => setIsDarkPhase(true), 1700)
    const interval = window.setInterval(() => {
      setIsDarkPhase((prev) => !prev)
    }, 6500)

    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(interval)
    }
  }, [reducedMotion])

  useFrame(() => {
    const shouldShow = scrollUniformRef.heroProgress < 0.42 && scrollUniformRef.ctaProgress < 0.05
    if (shouldShow !== heroOverlayVisible) {
      setHeroOverlayVisible(shouldShow)
    }
  })

  const activeShips = HERO_SHIPS.slice(0, shipCount)

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[18, 26, -18]} intensity={1.45} />
      <directionalLight position={[-14, 10, 14]} intensity={0.45} />

      <CameraRig reducedMotion={reducedMotion} />
      <Ocean segments={segments} reducedMotion={reducedMotion} />

      {scrollUniformRef.ctaProgress < 0.1 &&
        activeShips.map((ship) => (
          <CargoShip
            key={ship.id}
            config={ship}
            reducedMotion={reducedMotion}
            isDarkPhase={isDarkPhase}
          />
        ))}

      <AisOverlay
        ships={activeShips}
        isDarkPhase={isDarkPhase}
        heroVisible={heroOverlayVisible}
      />
    </>
  )
}

/**
 * Single fixed full-viewport React Three Fiber canvas behind the page.
 * - Caps DPR at Math.min(devicePixelRatio, 1.75)
 * - Adapts wave segments & ship count via PerformanceMonitor
 * - Pauses rendering (`frameloop="demand"`) when faded out in middle light sections
 */
export default function OceanCanvas() {
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const isMobile = useLandingStore((s) => s.isMobile)
  const [degraded, setDegraded] = useState(false)
  const [active, setActive] = useState(true)

  useEffect(() => {
    // Poll canvasVisible lightly on scroll so we can pause R3F frameloop in light sections
    const onScroll = () => {
      const shouldBeActive =
        scrollUniformRef.heroProgress < 0.98 || scrollUniformRef.ctaProgress > 0.02
      scrollUniformRef.canvasVisible = shouldBeActive
      setActive(shouldBeActive)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (reducedMotion || isMobile) return
    const onPointerMove = (e: MouseEvent) => {
      scrollUniformRef.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      scrollUniformRef.pointerY = -(e.clientY / window.innerHeight) * 2 + 1
    }
    window.addEventListener('mousemove', onPointerMove, { passive: true })
    return () => window.removeEventListener('mousemove', onPointerMove)
  }, [reducedMotion, isMobile])

  const segments = isMobile || degraded ? 64 : 112
  const shipCount = isMobile ? 2 : degraded ? 3 : 4

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
      style={{ opacity: active ? 1 : 0 }}
    >
      <Canvas
        dpr={[1, 1.75]}
        frameloop={active ? 'always' : 'demand'}
        camera={{ fov: 44, near: 0.5, far: 260, position: [0, 5.8, 24.5] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <PerformanceMonitor
          onDecline={() => setDegraded(true)}
          onIncline={() => setDegraded(false)}
        />
        <SceneContent
          segments={segments}
          shipCount={shipCount}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  )
}
