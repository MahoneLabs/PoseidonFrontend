import { lazy, Suspense, useEffect, useState } from 'react'
import { Icon } from '@iconify/react'
import { ICONS } from '../lib/icons'
import { useLandingStore } from '../state/useLandingStore'

const ShipRouteCanvas = lazy(() => import('../scenes/ShipRouteCanvas'))

const JOURNEY_STAGES = [
  {
    id: 'ask',
    role: 'ANALYST',
    icon: ICONS.search,
    title: 'Plain-English query sent',
    description:
      'An analyst asks about AIS gaps, loitering, encounters, or 5 NM inshore activity across Nigeria’s EEZ without writing SQL or filtering raw CSV files.',
    tags: ['Plain English', 'Preset chips', 'Zero SQL'],
    note: 'Poseidon picks an audited analytical tool and shows its exact arguments.',
  },
  {
    id: 'detect',
    role: 'POSEIDON',
    icon: ICONS.radar,
    title: 'Published rules applied',
    description:
      'The backend checks AIS off-time, offshore distance, vessel proximity, and the 5 NM corridor from the Sea Fisheries Regulations 1992.',
    tags: ['12 h+ AIS gap', '5 NM inshore', 'For review'],
    note: 'Every flag stays neutral and states the exact threshold that triggered it.',
  },
  {
    id: 'map',
    role: 'CHART',
    icon: ICONS.mapPin,
    title: 'Offline EEZ chart synced',
    description:
      'Vessel markers, dashed amber gap lines, and the indicative Nigerian EEZ render from bundled Natural Earth geometry — synced two-way with the results table.',
    tags: ['Offline vector', 'Two-way sync', 'Distinct shapes'],
    note: 'Clicking any row highlights the matching vessel marker immediately.',
  },
  {
    id: 'sources',
    role: 'AUDIT',
    icon: ICONS.database,
    title: 'Sources & licences attached',
    description:
      'Every answer ships with a Sources panel listing the tool, copyable arguments, Global Fishing Watch licence, threshold citations, and honest blind-spot limits.',
    tags: ['GFW CC BY-NC 4.0', 'Copyable args', 'UTC timestamps'],
    note: 'Nothing appears on screen without a visible source behind it.',
  },
  {
    id: 'briefing',
    role: 'BRIEFING',
    icon: ICONS.fileText,
    title: 'Cited A4 briefing exported',
    description:
      'One click generates a structured briefing where every factual sentence carries a citation chip linked back to its underlying data row, ready for PDF export.',
    tags: ['Row citations', 'A4 PDF export', 'Offline ready'],
    note: 'Uncited factual claims are blocked automatically before display.',
  },
]

export function WorkflowJourney() {
  const [activeStage, setActiveStage] = useState(2)
  const [paused, setPaused] = useState(false)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)

  useEffect(() => {
    if (reducedMotion || paused) return
    const timer = window.setInterval(() => {
      setActiveStage((prev) => (prev + 1) % JOURNEY_STAGES.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [paused, reducedMotion])

  const current = JOURNEY_STAGES[activeStage] ?? JOURNEY_STAGES[0]

  return (
    <section
      id="journey"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-labelledby="journey-heading"
      className="relative overflow-hidden border-b border-[var(--blue-200)] bg-[var(--white)] pt-24 pb-8"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--blue-600)]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--blue-600)]"
              aria-hidden="true"
            />
            End-to-end trace
          </p>
          <h2
            id="journey-heading"
            className="mt-2.5 text-[30px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[var(--navy-900)] sm:text-[42px]"
          >
            From raw vessel signal to{' '}
            <span className="text-[var(--blue-600)]">cited briefing.</span>
          </h2>
        </div>

        {/* Drova-style left timeline + right dark detail card */}
        <div className="mt-12 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left: Interactive vertical stage list */}
          <ol className="relative space-y-2 lg:col-span-6" aria-label="Analysis lifecycle stages">
            {JOURNEY_STAGES.map((stage, idx) => {
              const isActive = idx === activeStage
              const isCompleted = idx < activeStage

              return (
                <li key={stage.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setPaused(true)
                      setActiveStage(idx)
                    }}
                    aria-current={isActive ? 'step' : undefined}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-left transition-all duration-200 ${
                      isActive
                        ? 'border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-card)]'
                        : 'border-transparent bg-transparent hover:bg-[var(--blue-50)]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isCompleted
                            ? 'border-[var(--blue-600)] bg-[var(--blue-600)] text-[var(--white)]'
                            : isActive
                              ? 'border-[var(--blue-500)] bg-[var(--blue-50)] text-[var(--blue-600)]'
                              : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--ink-500)]'
                        }`}
                      >
                        <Icon
                          icon={isCompleted ? ICONS.check : stage.icon}
                          width={15}
                          height={15}
                          aria-hidden="true"
                        />
                      </span>
                      <span
                        className={`truncate text-[14px] font-bold ${
                          isActive || isCompleted
                            ? 'text-[var(--navy-900)]'
                            : 'text-[var(--ink-500)]'
                        }`}
                      >
                        {stage.title}
                      </span>
                    </div>

                    <span className="shrink-0 font-mono text-[11px] font-bold tracking-[0.08em] text-[var(--ink-500)]">
                      {stage.role}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          {/* Right: Deep navy active stage detail card */}
          <div
            aria-live="polite"
            className="rounded-[20px] border border-[var(--navy-700)] bg-[var(--navy-900)] p-7 text-[var(--white)] shadow-[var(--shadow-float)] lg:col-span-6"
          >
            <p className="text-[12px] font-bold text-[var(--blue-300)]">
              Stage {activeStage + 1} of {JOURNEY_STAGES.length} &middot; {current.role}
            </p>
            <h3 className="mt-2 text-[24px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--white)] sm:text-[28px]">
              {current.title}
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--blue-100)]/85">
              {current.description}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {current.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--white)]/15 bg-[var(--navy-700)]/55 px-3 py-1 text-[12px] font-semibold text-[var(--blue-100)]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-[12px] border border-[var(--white)]/14 bg-[var(--navy-700)]/30 p-3.5 text-[13px] text-[var(--blue-100)]/90">
              <Icon
                icon={ICONS.shieldCheck}
                width={17}
                height={17}
                className="mt-0.5 shrink-0 text-[var(--blue-300)]"
                aria-hidden="true"
              />
              <span>{current.note}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width Three.js 3D curved shipping route with moving cargo ship */}
      <div className="mt-4 w-full">
        <Suspense fallback={<div className="h-[210px] sm:h-[250px]" />}>
          <ShipRouteCanvas
            activeStage={activeStage}
            totalStages={JOURNEY_STAGES.length}
          />
        </Suspense>
      </div>
    </section>
  )
}
