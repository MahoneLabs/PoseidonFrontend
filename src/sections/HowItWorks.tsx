import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MockWorkspace } from '../components/MockWorkspace'
import { useLandingStore } from '../state/useLandingStore'

gsap.registerPlugin(ScrollTrigger)

const ParticleWaveCanvas = lazy(() => import('../scenes/ParticleWaveCanvas'))

const TABS = [
  {
    step: 0,
    label: '01 · Ask / Speak',
    calloutTitle: 'Ask / Speak in plain English',
    summary: 'Type or speak a question about vessel activity, use voice commands, and hear clear answers read aloud.',
  },
  {
    step: 2,
    label: '02 · Map & List',
    calloutTitle: 'All Nigerian waters on one screen',
    summary: 'See flagged vessels on an interactive full-screen map, linked directly to the results list.',
  },
  {
    step: 3,
    label: '03 · Sources',
    calloutTitle: 'Every rule and source visible',
    summary: 'Check exactly where the data came from, which thresholds applied, and the data licence.',
  },
  {
    step: 4,
    label: '04 · Briefing',
    calloutTitle: 'One-click briefing ready to share',
    summary: 'Create a clean briefing where every fact links back to its vessel record, ready for PDF export.',
  },
]

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [activeIndex, setActiveIndex] = useState(1)
  const [paused, setPaused] = useState(false)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)

  const currentTab = TABS[activeIndex] ?? TABS[1]

  useEffect(() => {
    if (reducedMotion || paused) return
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % TABS.length)
    }, 5200)
    return () => window.clearInterval(timer)
  }, [paused, reducedMotion])

  useEffect(() => {
    const section = sectionRef.current
    if (!section || reducedMotion) return

    const ctx = gsap.context(() => {
      if (stageRef.current) {
        gsap.fromTo(
          stageRef.current,
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: { trigger: section, start: 'top 74%', once: true },
          }
        )
      }
    }, section)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-labelledby="how-it-works-heading"
      className="relative overflow-hidden bg-[var(--navy-900)] py-16 text-[var(--white)] sm:py-24 lg:py-32"
    >
      {/* Three.js 3D undulating particle-wave ocean background */}
      <Suspense fallback={null}>
        <ParticleWaveCanvas />
      </Suspense>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--blue-300)]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--blue-300)]"
              aria-hidden="true"
            />
            Product tour
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2.5 text-[30px] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--white)] sm:text-[48px] sm:leading-[1.08]"
          >
            See Poseidon{' '}
            <span className="text-[var(--blue-300)]">in action.</span>
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--blue-100)]/80 sm:text-[16px]">
            This is the workspace that turns ship tracking data into clear maps, transparent sources, and ready-to-share briefings.
          </p>
        </div>

        {/* Drova-style pill tab bar (2x2 balanced grid on mobile, inline pills on sm+) */}
        <div
          role="tablist"
          aria-label="Poseidon workflow stages"
          className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-2 sm:mt-8 sm:flex sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center"
        >
          {TABS.map((tab, idx) => {
            const active = activeIndex === idx
            return (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setPaused(true)
                  setActiveIndex(idx)
                }}
                className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-2 text-center text-[12px] font-semibold transition-all duration-200 sm:px-4 sm:text-[13px] ${
                  active
                    ? 'border-[var(--white)] bg-[var(--white)] text-[var(--navy-900)] shadow-[var(--shadow-float)]'
                    : 'border-[var(--white)]/18 bg-[var(--navy-900-glass)] text-[var(--blue-100)] backdrop-blur-md hover:border-[var(--white)]/40 hover:text-[var(--white)]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Centered translucent callout box directly above browser frame */}
        <div className="mx-auto mt-4 max-w-xl rounded-[14px] border border-[var(--white)]/14 bg-[var(--navy-900-glass)] px-4 py-3.5 text-center backdrop-blur-md sm:mt-5 sm:px-6 sm:py-4">
          <p className="text-[15px] font-bold text-[var(--white)] sm:text-[16px]">
            {currentTab.calloutTitle}
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--blue-100)]/80 sm:text-[13px]">
            {currentTab.summary}
          </p>
        </div>

        {/* Browser-framed interactive Poseidon Workspace floating over the 3D particle wave */}
        <div ref={stageRef} className="mt-8" aria-live="polite">
          <div className="overflow-hidden rounded-[16px] border border-[var(--white)]/20 bg-[var(--white)] shadow-[var(--shadow-float)]">
            {/* Minimal browser chrome bar */}
            <div className="flex items-center justify-between gap-2 border-b border-[var(--blue-200)] bg-[var(--blue-50)] px-3 py-2.5 sm:px-4">
              <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--danger)]/75" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--event-ais-gap)]/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--success)]/80" />
              </div>
            
              <span className="hidden w-10 sm:inline-block" aria-hidden="true" />
            </div>

            <MockWorkspace step={currentTab.step} />
          </div>
        </div>
      </div>
    </section>
  )
}
