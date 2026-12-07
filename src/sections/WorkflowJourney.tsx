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
    title: 'Ask / Speak in plain English',
    description:
      'Type/speak a simple question about ships turning off their trackers, stopping far offshore, meeting at sea, or fishing near the coast. No spreadsheets or coding required.',
    tags: ['Plain English', 'Voice input', 'No coding'],
    note: 'Poseidon runs a checked search and shows you exactly what it looked up.',
  },
  {
    id: 'detect',
    role: 'POSEIDON',
    icon: ICONS.radar,
    title: 'Clear rules checked',
    description:
      'Poseidon checks how long a vessel’s tracker was off, how far it was from shore, whether two ships met at sea, and Nigeria’s 5 NM coastal fishing rule.',
    tags: ['12 h+ tracker off', '5 NM coastal rule', 'For review'],
    note: 'Every flag stays neutral and explains the exact rule in plain words.',
  },
  {
    id: 'map',
    role: 'MAP',
    icon: ICONS.mapPin,
    title: 'Map and list linked',
    description:
      'Flagged ships, dashed gap lines, and Nigeria’s maritime zones appear on an interactive map with full-screen control-room view, linked directly to the results list.',
    tags: ['Full-screen map', 'Click to highlight', 'Clear shapes'],
    note: 'Clicking any vessel in the list highlights it on the map immediately.',
  },
  {
    id: 'sources',
    role: 'SOURCES',
    icon: ICONS.database,
    title: 'Sources shown clearly',
    description:
      'Every answer includes a Sources panel showing where the data came from, which rules were applied, the data licence, and what satellite tracking cannot see.',
    tags: ['Open data', 'Published rules', 'UTC times'],
    note: 'Nothing appears on screen without a clear source behind it.',
  },
  {
    id: 'briefing',
    role: 'BRIEFING',
    icon: ICONS.fileText,
    title: 'Briefing ready to share',
    description:
      'One click creates a structured briefing where every factual sentence links back to its vessel record, ready to save or share as a PDF.',
    tags: ['Linked facts', 'PDF download', 'Ready to share'],
    note: 'Statements without a vessel record behind them are never shown.',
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
      className="relative overflow-hidden border-b border-[var(--blue-200)] bg-[var(--white)] pt-16 pb-6 sm:pt-24 sm:pb-8"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--blue-600)]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--blue-600)]"
              aria-hidden="true"
            />
            How it works
          </p>
          <h2
            id="journey-heading"
            className="mt-2.5 text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[var(--navy-900)] sm:text-[42px]"
          >
            From ship movement to{' '}
            <span className="text-[var(--blue-600)]">verified briefing.</span>
          </h2>
        </div>

        {/* Drova-style left timeline + right dark detail card */}
        <div className="mt-8 grid grid-cols-1 items-center gap-6 sm:mt-12 sm:gap-8 lg:grid-cols-12">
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
                    className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-[14px] border px-3 py-2.5 text-left transition-all duration-200 sm:gap-3 sm:px-4 sm:py-3 ${
                      isActive
                        ? 'border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-card)]'
                        : 'border-transparent bg-transparent hover:bg-[var(--blue-50)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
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
                        className={`truncate text-[13.5px] font-bold sm:text-[14px] ${
                          isActive || isCompleted
                            ? 'text-[var(--navy-900)]'
                            : 'text-[var(--ink-500)]'
                        }`}
                      >
                        {stage.title}
                      </span>
                    </div>

                    <span className="shrink-0 font-mono text-[10px] font-bold tracking-[0.08em] text-[var(--ink-500)] sm:text-[11px]">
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
            className="rounded-[20px] border border-[var(--navy-700)] bg-[var(--navy-900)] p-5 text-[var(--white)] shadow-[var(--shadow-float)] sm:p-7 lg:col-span-6"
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
