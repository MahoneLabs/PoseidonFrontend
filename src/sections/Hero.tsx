import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Icon } from '@iconify/react'
import heroCargoOcean from '../assets/images/hero-cargo-ocean.jpg'
import { MagneticButton } from '../components/MagneticButton'
import { ForReviewChip } from '../components/ForReviewChip'
import { ICONS } from '../lib/icons'
import { scrollToAnchor } from '../hooks/useLenis'
import { useLandingStore } from '../state/useLandingStore'

gsap.registerPlugin(ScrollTrigger)

/**
 * Full-bleed real cargo-ship ocean hero modeled on usedrova.app:
 * - Living animated ocean photograph (slow swell + water glint + scroll & pointer parallax)
 * - Bold two-tone headline on the left with clean pill CTAs
 * - Two floating frosted-glass live telemetry cards in the bottom-right corner
 *   demonstrating the Poseidon AIS-gap & citation story within 2 seconds of load
 */
export function Hero() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const bgParallaxRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const [isDarkPhase, setIsDarkPhase] = useState(false)

  const setIsScrolledPastHero = useLandingStore((s) => s.setIsScrolledPastHero)
  const setDemoModalOpen = useLandingStore((s) => s.setDemoModalOpen)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const isMobile = useLandingStore((s) => s.isMobile)

  // Trigger the AIS "goes dark" live card moment within 1.8s of load
  useEffect(() => {
    if (reducedMotion) {
      setIsDarkPhase(true)
      return
    }
    const timer = window.setTimeout(() => setIsDarkPhase(true), 1700)
    const interval = window.setInterval(() => setIsDarkPhase((v) => !v), 7000)
    return () => {
      window.clearTimeout(timer)
      window.clearInterval(interval)
    }
  }, [reducedMotion])

  // Smooth GSAP entrance, scroll parallax, and subtle desktop mouse parallax
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      if (!reducedMotion && contentRef.current) {
        const items = contentRef.current.querySelectorAll('.hero-reveal')
        gsap.fromTo(
          items,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.1,
            ease: 'power4.out',
          }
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
            bgParallaxRef.current.style.transform = `translate3d(0, ${self.progress * 70}px, 0) scale(${1 + self.progress * 0.06})`
          }
        },
      })
    }, section)

    return () => ctx.revert()
  }, [reducedMotion, setIsScrolledPastHero])

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reducedMotion || isMobile || !bgParallaxRef.current) return
    const nx = (e.clientX / window.innerWidth - 0.5) * -14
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
      className="relative flex min-h-screen items-center overflow-hidden bg-[var(--navy-900)] pt-28 pb-16"
    >
      {/* Full-bleed living real ocean + cargo ship photograph */}
      <div
        ref={bgParallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 will-change-transform"
      >
        <img
          src={heroCargoOcean}
          alt=""
          fetchPriority="high"
          className="animate-ocean-swell h-full w-full object-cover object-[68%_center]"
        />
      </div>

      {/* Flat translucent readability tint (no decorative gradients) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[var(--navy-900)]/58"
      />

      {/* Main Content Container */}
      <div
        ref={contentRef}
        className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-end gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8"
      >
        {/* Left: Drova-style clean, bold two-tone headline + concise subhead + pill CTAs */}
        <div className="lg:col-span-7">
          <h1
            id="hero-heading"
            className="hero-reveal text-[44px] font-extrabold leading-[1.04] tracking-[-0.03em] text-[var(--white)] sm:text-[58px] lg:text-[66px]"
          >
            Maritime intelligence
            <br />
            for Nigeria&apos;s{' '}
            <span className="text-[var(--blue-300)]">ocean waters.</span>
          </h1>

          <p className="hero-reveal mt-6 max-w-xl text-[17px] leading-relaxed text-[var(--blue-100)]/90 sm:text-[18px]">
            Global Fishing Watch sees the ships. Poseidon tells a Nigerian analyst which ones matter and why — with a linked map, traceable sources, and a cited briefing in plain English.
          </p>

          <div className="hero-reveal mt-8 flex flex-wrap items-center gap-3.5">
            <MagneticButton>
              <button
                type="button"
                onClick={() => scrollToAnchor('#cta')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--blue-600)] px-6 py-3.5 text-[15px] font-semibold text-[var(--white)] shadow-[var(--shadow-float)] transition-colors hover:bg-[var(--navy-700)]"
              >
                Request pilot access
                <Icon icon={ICONS.arrowRight} width={17} height={17} aria-hidden="true" />
              </button>
            </MagneticButton>

            <MagneticButton strength={0.18}>
              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--white)]/25 bg-[var(--navy-900-glass)] px-6 py-3.5 text-[15px] font-semibold text-[var(--white)] backdrop-blur-md transition-colors hover:border-[var(--white)]/50 hover:bg-[var(--navy-700)]/70"
              >
                <Icon icon={ICONS.play} width={15} height={15} aria-hidden="true" />
                Watch demo
              </button>
            </MagneticButton>
          </div>
        </div>

        {/* Right bottom: Drova-style floating frosted glass telemetry cards */}
        <div className="hero-reveal flex flex-col gap-3 lg:col-span-5 lg:items-end">
          {/* Card 1: Live AIS Gap Flag */}
          <div
            className={`w-full max-w-sm rounded-[16px] border p-4 backdrop-blur-md transition-colors duration-300 ${
              isDarkPhase
                ? 'border-[var(--event-ais-gap)]/60 bg-[var(--navy-900-card)]'
                : 'border-[var(--white)]/15 bg-[var(--navy-900-glass)]'
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                  isDarkPhase
                    ? 'border-[var(--event-ais-gap)]/50 bg-[var(--event-ais-gap)]/15 text-[var(--event-ais-gap)]'
                    : 'border-[var(--blue-300)]/30 bg-[var(--blue-500)]/15 text-[var(--blue-300)]'
                }`}
              >
                <Icon icon={ICONS.ship} width={18} height={18} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[14px] font-bold text-[var(--white)]">
                    {isDarkPhase ? 'AIS gap · 63 NM off Lagos' : 'MV Lagos Trader · 11.4 kn'}
                  </p>
                  {isDarkPhase && <ForReviewChip />}
                </div>
                <p className="mt-1 text-[12px] leading-snug text-[var(--blue-100)]/85">
                  {isDarkPhase
                    ? 'AIS off for 14 h, began 63 NM offshore (rule: 12 h or more, 50 NM or more)'
                    : 'MMSI 657204810 · Tracking normally inside Nigerian EEZ'}
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Traceable Citation */}
          <div className="w-full max-w-sm rounded-[16px] border border-[var(--white)]/15 bg-[var(--navy-900-glass)] p-4 backdrop-blur-md">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--blue-300)]/30 bg-[var(--blue-500)]/15 text-[var(--blue-300)]">
                <Icon icon={ICONS.shieldCheck} width={18} height={18} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-[var(--white)]">
                  Briefing cited · Row R-014
                </p>
                <p className="mt-0.5 font-mono text-[12px] text-[var(--blue-300)]">
                  Global Fishing Watch · All times UTC
                </p>
              </div>
            </div>
          </div>

          <p className="pr-1 font-mono text-[12px] text-[var(--blue-100)]/75">
            Illustrative vessel telemetry • All times UTC
          </p>
        </div>
      </div>
    </section>
  )
}
