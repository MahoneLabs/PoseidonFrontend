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
    label: '01 · Ask',
    calloutTitle: 'Plain-English maritime questions',
    summary: 'Ask a question and see the exact verified analytical tool and arguments run.',
  },
  {
    step: 2,
    label: '02 · Map & Table',
    calloutTitle: 'Your whole EEZ on one screen',
    summary: 'Inspect flagged events on an offline Nigerian EEZ chart synced two-way with the results table.',
  },
  {
    step: 3,
    label: '03 · Sources',
    calloutTitle: 'Every threshold and licence visible',
    summary: 'Review the dataset, licence, copyable arguments, and published threshold citations.',
  },
  {
    step: 4,
    label: '04 · Cited Briefing',
    calloutTitle: 'One-click cited A4 briefing',
    summary: 'Generate a structured briefing where every factual sentence links back to its data row.',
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
      className="relative overflow-hidden bg-[var(--navy-900)] py-24 sm:py-32 text-[var(--white)]"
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
            className="mt-2.5 text-[34px] font-extrabold leading-[1.08] tracking-[-0.025em] text-[var(--white)] sm:text-[48px]"
          >
            See Poseidon{' '}
            <span className="text-[var(--blue-300)]">in action.</span>
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--blue-100)]/80 sm:text-[16px]">
            This is the workspace that turns raw AIS feeds into linked charts, verifiable sources, and cited briefings.
          </p>
        </div>

        {/* Drova-style pill tab bar (crisp white active pill on dark navy) */}
        <div
          role="tablist"
          aria-label="Poseidon workflow stages"
          className="mx-auto mt-8 flex flex-wrap items-center justify-center gap-2"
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
                className={`cursor-pointer rounded-full border px-4 py-2 text-[13px] font-semibold transition-all duration-200 ${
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
        <div className="mx-auto mt-5 max-w-xl rounded-[14px] border border-[var(--white)]/14 bg-[var(--navy-900-glass)] px-6 py-4 text-center backdrop-blur-md">
          <p className="text-[16px] font-bold text-[var(--white)]">
            {currentTab.calloutTitle}
          </p>
          <p className="mt-1 text-[13px] text-[var(--blue-100)]/80">
            {currentTab.summary}
          </p>
        </div>

        {/* Browser-framed interactive Poseidon Workspace floating over the 3D particle wave */}
        <div ref={stageRef} className="mt-8" aria-live="polite">
          <div className="overflow-hidden rounded-[16px] border border-[var(--white)]/20 bg-[var(--white)] shadow-[var(--shadow-float)]">
            {/* Minimal browser chrome bar */}
            <div className="flex items-center justify-between border-b border-[var(--blue-200)] bg-[var(--blue-50)] px-4 py-2.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--danger)]/75" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--event-ais-gap)]/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--success)]/80" />
              </div>
              <span className="rounded-md border border-[var(--blue-200)] bg-[var(--white)] px-3 py-0.5 font-mono text-[12px] text-[var(--ink-500)]">
                poseidon.maritime.ng/workspace
              </span>
              <span className="w-10" aria-hidden="true" />
            </div>

            <MockWorkspace step={currentTab.step} />
          </div>
        </div>
      </div>
    </section>
  )
}
