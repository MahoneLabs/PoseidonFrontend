import { useEffect } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLandingStore } from '../state/useLandingStore'

gsap.registerPlugin(ScrollTrigger)

let sharedLenis: Lenis | null = null

export function scrollToAnchor(target: string | number) {
  if (sharedLenis) {
    sharedLenis.scrollTo(target, { duration: 1.15 })
  } else if (typeof target === 'string') {
    const el = document.querySelector(target)
    el?.scrollIntoView({ behavior: 'auto' })
  } else {
    window.scrollTo({ top: target })
  }
}

/**
 * Initializes Lenis smooth scrolling synced with GSAP + ScrollTrigger
 * using a single RAF loop (`gsap.ticker.add`).
 * Disabled automatically when `prefers-reduced-motion: reduce` is active.
 */
export function useLenis() {
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const demoModalOpen = useLandingStore((s) => s.demoModalOpen)

  useEffect(() => {
    if (!sharedLenis) return
    if (demoModalOpen) {
      sharedLenis.stop()
    } else {
      sharedLenis.start()
    }
  }, [demoModalOpen])

  useEffect(() => {
    if (reducedMotion) {
      sharedLenis = null
      ScrollTrigger.refresh()
      return
    }

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      syncTouch: false, // Leave touch native on mobile
    })

    sharedLenis = lenis
    lenis.on('scroll', ScrollTrigger.update)

    const tick = (time: number) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      sharedLenis = null
    }
  }, [reducedMotion])
}
