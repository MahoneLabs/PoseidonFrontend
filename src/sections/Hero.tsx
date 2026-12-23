import { lazy, Suspense, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Icon } from '@iconify/react'
import heroCargoOcean from '../assets/images/hero-cargo-ocean.jpg'
import { OceanTelemetryCanvas } from '../components/OceanTelemetryCanvas'
import { MagneticButton } from '../components/MagneticButton'
import { ICONS } from '../lib/icons'
import { useLandingStore } from '../state/useLandingStore'

const HeroOceanPhotoCanvas = lazy(() => import('../scenes/HeroOceanPhotoCanvas'))

gsap.registerPlugin(ScrollTrigger)

export function Hero() {
  const navigate = useNavigate()
  const sectionRef = useRef<HTMLElement | null>(null)
  const bgParallaxRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)

  const setIsScrolledPastHero = useLandingStore((s) => s.setIsScrolledPastHero)
  const setDemoModalOpen = useLandingStore((s) => s.setDemoModalOpen)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const isMobile = useLandingStore((s) => s.isMobile)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      if (!reducedMotion && contentRef.current) {
        const items = contentRef.current.querySelectorAll('.hero-reveal')
        gsap.fromTo(
          items,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.95,
            stagger: 0.11,
            ease: 'power4.out',
          },
        )
      }

      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
        onUpdate: (self) => {
          setIsScrolledPastHero(self.progress > 0.72)
          if (!reducedMotion && bgParallaxRef.current) {
            bgParallaxRef.current.style.transform = `translate3d(0, ${self.progress * 75}px, 0) scale(${1 + self.progress * 0.06})`
          }
        },
      })
    }, section)

    return () => ctx.revert()
  }, [reducedMotion, setIsScrolledPastHero])

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reducedMotion || isMobile || !bgParallaxRef.current) return
    const nx = (e.clientX / window.innerWidth - 0.5) * -16
    const ny = (e.clientY / window.innerHeight - 0.5) * -10
    gsap.to(bgParallaxRef.current, {
      x: nx,
      y: ny,
      duration: 1.2,
      ease: 'power2.out',
      overwrite: 'auto',
    })
  }

  return (
    <section
      id="hero"
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      aria-labelledby="hero-heading"
      className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[var(--navy-900)] pt-24 pb-12 sm:pt-28 sm:pb-20"
    >
      {/* Full-bleed real cargo-ship ocean photograph + live WebGL wave animation shader */}
      <div
        ref={bgParallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 will-change-transform"
      >
        {/* Instant first-paint photograph (also serves as reduced-motion fallback) */}
        <img
          src={heroCargoOcean}
          alt=""
          fetchPriority="high"
          className="h-full w-full object-cover object-[64%_center]"
        />
        {/* 60fps WebGL water-wave & ship-swell animation over the real photograph */}
        <Suspense fallback={null}>
          <HeroOceanPhotoCanvas />
        </Suspense>
      </div>

      {/* Flat translucent readability tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[var(--navy-900)]/58"
      />

      {/* Live 60fps maritime shipping lanes, beacons & drifting ocean particles */}
      <OceanTelemetryCanvas variant="hero" />

      {/* Centered Hero Content */}
      <div
        ref={contentRef}
        className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-4 text-center sm:px-6 lg:px-8"
      >
        <h1
          id="hero-heading"
          className="hero-reveal text-[34px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[var(--white)] sm:text-[54px] sm:leading-[1.06] lg:text-[68px]"
        >
          Maritime intelligence
          <br />
          for Nigeria&apos;s{' '}
          <span className="text-[var(--blue-300)]">ocean waters.</span>
        </h1>

        <p className="hero-reveal mt-4 max-w-2xl text-[15.5px] leading-relaxed text-[var(--blue-100)]/90 sm:mt-6 sm:text-[19px]">
          Global Fishing Watch sees the ships. Poseidon tells a Nigerian analyst which ones matter
          and why, with a linked map, traceable sources, and a cited briefing in plain English.
        </p>

        <div className="hero-reveal mt-7 flex w-full max-w-xs flex-col items-stretch justify-center gap-3 sm:mt-9 sm:max-w-none sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          <MagneticButton className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--blue-600)] px-7 py-3.5 text-[15px] font-semibold text-[var(--white)] shadow-[var(--shadow-float)] transition-all duration-200 hover:bg-[var(--navy-700)] sm:w-auto"
            >
              Get started
              <Icon icon={ICONS.arrowRight} width={17} height={17} aria-hidden="true" />
            </button>
          </MagneticButton>

          <MagneticButton strength={0.18} className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--white)]/25 bg-[var(--navy-900-glass)] px-7 py-3.5 text-[15px] font-semibold text-[var(--white)] backdrop-blur-md transition-colors hover:border-[var(--white)]/50 hover:bg-[var(--navy-700)]/70 sm:w-auto"
            >
              <Icon icon={ICONS.play} width={15} height={15} aria-hidden="true" />
              Request a demo
            </button>
          </MagneticButton>
        </div>
      </div>
    </section>
  )
}
