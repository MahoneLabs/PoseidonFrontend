import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Icon } from '@iconify/react'
import heroCargoOcean from '../assets/images/hero-cargo-ocean.jpg'
import { OceanTelemetryCanvas } from '../components/OceanTelemetryCanvas'
import { MagneticButton } from '../components/MagneticButton'
import { ForReviewChip } from '../components/ForReviewChip'
import { ICONS } from '../lib/icons'
import { scrollToAnchor } from '../hooks/useLenis'
import { useLandingStore } from '../state/useLandingStore'

gsap.registerPlugin(ScrollTrigger)

const LIVE_FEED_EVENTS = [
  {
    id: 'ev-1',
    icon: ICONS.ship,
    accent: 'amber' as const,
    title: 'Tracker off · 63 NM off Lagos',
    detail: 'MV Lagos Trader · Signal off 14 h (rule: 12 h+, 50 NM+)',
    forReview: true,
  },
  {
    id: 'ev-2',
    icon: ICONS.shieldCheck,
    accent: 'blue' as const,
    title: 'Briefing ready · Source linked',
    detail: 'Backed by Global Fishing Watch · 02:15 UTC',
    forReview: false,
  },
  {
    id: 'ev-3',
    icon: ICONS.radar,
    accent: 'amber' as const,
    title: 'Coastal fishing · 3 NM off Lekki',
    detail: 'FV Lekki Harvest · Inside 5 NM coastal zone (1992 Regs)',
    forReview: true,
  },
  {
    id: 'ev-4',
    icon: ICONS.compass,
    accent: 'blue' as const,
    title: 'Two vessels met · 44 NM off Bonny',
    detail: 'Within 500 m for 3.2 h · All times UTC',
    forReview: true,
  },
]

export function Hero() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const bgParallaxRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const [feedIndex, setFeedIndex] = useState(0)

  const setIsScrolledPastHero = useLandingStore((s) => s.setIsScrolledPastHero)
  const setDemoModalOpen = useLandingStore((s) => s.setDemoModalOpen)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const isMobile = useLandingStore((s) => s.isMobile)

  // Cycle the live bottom-right notification cards smoothly like Drova's live dispatch feed
  useEffect(() => {
    if (reducedMotion) return
    const interval = window.setInterval(() => {
      setFeedIndex((prev) => (prev + 1) % LIVE_FEED_EVENTS.length)
    }, 4200)
    return () => window.clearInterval(interval)
  }, [reducedMotion])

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

  const cardPrimary = LIVE_FEED_EVENTS[feedIndex]
  const cardSecondary = LIVE_FEED_EVENTS[(feedIndex + 1) % LIVE_FEED_EVENTS.length]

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

      {/* Flat translucent readability tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[var(--navy-900)]/56"
      />

      {/* Live 60fps maritime shipping lanes, beacons & drifting ocean particles */}
      <OceanTelemetryCanvas variant="hero" />

      {/* Main Content Container */}
      <div
        ref={contentRef}
        className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-end gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8"
      >
        {/* Left: Bold two-tone headline + concise subhead + pill CTAs */}
        <div className="lg:col-span-7">
          <div className="hero-reveal mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--white)]/15 bg-[var(--navy-900-glass)] px-3.5 py-1.5 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--blue-300)] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--blue-300)]" />
            </span>
            <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--blue-100)]">
              Nigerian Waters &middot; Maritime Intelligence
            </span>
          </div>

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
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--blue-600)] px-6 py-3.5 text-[15px] font-semibold text-[var(--white)] shadow-[var(--shadow-float)] transition-all duration-200 hover:bg-[var(--navy-700)]"
              >
                Get started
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
                Request a demo
              </button>
            </MagneticButton>
          </div>
        </div>

        {/* Right bottom: Animated cycling frosted-glass telemetry stack */}
        <div className="hero-reveal flex flex-col gap-3 lg:col-span-5 lg:items-end">
          {[cardPrimary, cardSecondary].map((card, idx) => (
            <div
              key={`${card.id}-${idx}`}
              className={`animate-toast-enter w-full max-w-sm rounded-[16px] border p-4 backdrop-blur-md ${
                idx === 0 && card.accent === 'amber'
                  ? 'border-[var(--event-ais-gap)]/55 bg-[var(--navy-900-card)]'
                  : 'border-[var(--white)]/15 bg-[var(--navy-900-glass)]'
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                    card.accent === 'amber'
                      ? 'border-[var(--event-ais-gap)]/50 bg-[var(--event-ais-gap)]/15 text-[var(--event-ais-gap)]'
                      : 'border-[var(--blue-300)]/30 bg-[var(--blue-500)]/15 text-[var(--blue-300)]'
                  }`}
                >
                  <Icon icon={card.icon} width={18} height={18} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[14px] font-bold text-[var(--white)]">
                      {card.title}
                    </p>
                    {card.forReview && <ForReviewChip />}
                  </div>
                  <p className="mt-1 text-[12px] leading-snug text-[var(--blue-100)]/85">
                    {card.detail}
                  </p>
                </div>
              </div>
            </div>
          ))}

          <p className="pr-1 font-mono text-[12px] text-[var(--blue-100)]/75">
            Illustrative activity &middot; All times UTC
          </p>
        </div>
      </div>
    </section>
  )
}
