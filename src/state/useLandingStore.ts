import { create } from 'zustand'

export type ActiveScene =
  | 'hero'
  | 'problem'
  | 'how-it-works'
  | 'detection'
  | 'trust'
  | 'audience'
  | 'nigeria'
  | 'sources'
  | 'cta'

interface LandingState {
  /** Overall page scroll progress (0..1) — updated throttled / for non-per-frame UI */
  activeScene: ActiveScene
  /** Whether the user has scrolled past the dark hero into light sections */
  isScrolledPastHero: boolean
  /** Accessibility reduced-motion flag */
  reducedMotion: boolean
  /** Mobile viewport flag (< 768px) */
  isMobile: boolean
  /** Demo modal open state */
  demoModalOpen: boolean

  setActiveScene: (scene: ActiveScene) => void
  setIsScrolledPastHero: (val: boolean) => void
  setReducedMotion: (val: boolean) => void
  setIsMobile: (val: boolean) => void
  setDemoModalOpen: (open: boolean) => void
}

/**
 * Shared mutable ref for 60fps scroll & pointer values consumed by Three.js uniforms
 * and camera rig WITHOUT triggering React re-renders per frame.
 */
export const scrollUniformRef = {
  /** 0 at top of hero, 1 when hero scroll transition completes */
  heroProgress: 0,
  /** 0..1 overall page scroll progress */
  pageProgress: 0,
  /** 0..1 visibility of the CTA ocean echo at bottom of page */
  ctaProgress: 0,
  /** Normalized pointer coordinates (-1..1) for subtle camera parallax */
  pointerX: 0,
  pointerY: 0,
  /** Whether the 3D canvas is currently visible (pauses R3F loop when false) */
  canvasVisible: true,
}

export const useLandingStore = create<LandingState>((set) => ({
  activeScene: 'hero',
  isScrolledPastHero: false,
  reducedMotion: false,
  isMobile: false,
  demoModalOpen: false,

  setActiveScene: (activeScene) => set({ activeScene }),
  setIsScrolledPastHero: (isScrolledPastHero) => set({ isScrolledPastHero }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setIsMobile: (isMobile) => set({ isMobile }),
  setDemoModalOpen: (demoModalOpen) => set({ demoModalOpen }),
}))
