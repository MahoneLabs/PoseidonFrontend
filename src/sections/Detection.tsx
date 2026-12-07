import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ForReviewChip } from '../components/ForReviewChip'
import { EventMarkerIcon } from '../components/EventMarkerIcon'
import { EVENT_STYLES, PRIMARY_DETECTION_TYPES, type EventType } from '../lib/eventStyles'
import { useLandingStore } from '../state/useLandingStore'

gsap.registerPlugin(ScrollTrigger)

function RuleTrajectoryGraphic({ type }: { type: EventType }) {
  const color = EVENT_STYLES[type].cssVar
  return (
    <svg
      viewBox="0 0 220 76"
      className="h-[74px] w-full rounded-[10px] border border-[var(--blue-200)] bg-[var(--map-ocean)]"
      role="img"
      aria-label={`${EVENT_STYLES[type].label} live trajectory pattern`}
    >
      <line x1="0" y1="38" x2="220" y2="38" stroke="var(--navy-700)" strokeOpacity="0.08" />
      <line x1="110" y1="0" x2="110" y2="76" stroke="var(--navy-700)" strokeOpacity="0.08" />

      {type === 'ais_gap' && (
        <>
          <path d="M18 48 Q54 42 82 40" stroke="var(--blue-500)" strokeWidth="2" fill="none" />
          <line
            x1="82"
            y1="40"
            x2="168"
            y2="28"
            stroke={color}
            strokeWidth="2.2"
            strokeDasharray="5 4"
            className="animate-dash-march"
          />
          <circle cx="82" cy="40" r="6" fill="var(--white)" stroke={color} strokeWidth="2.5" />
          <circle cx="168" cy="28" r="4.5" fill={color} />
          <text x="98" y="21" fontSize="10" fontFamily="var(--font-mono)" fill="var(--navy-700)">
            12 h+ &middot; 50 NM+
          </text>
        </>
      )}

      {type === 'loitering' && (
        <>
          <path
            d="M36 52 C68 52 84 24 110 38 C132 48 126 22 110 38"
            stroke="var(--blue-500)"
            strokeWidth="1.8"
            fill="none"
            opacity="0.8"
          />
          <circle cx="110" cy="38" r="18" fill={color} opacity="0.14" />
          <polygon points="110,29 119,38 110,47 101,38" fill={color} />
          <text x="136" y="42" fontSize="10" fontFamily="var(--font-mono)" fill="var(--navy-700)">
            &lt; 2 knots &middot; 20 NM+
          </text>
        </>
      )}

      {type === 'encounter' && (
        <>
          <path d="M24 56 L94 38" stroke="var(--blue-500)" strokeWidth="1.8" fill="none" />
          <path d="M196 20 L126 38" stroke="var(--blue-500)" strokeWidth="1.8" fill="none" />
          <line x1="94" y1="38" x2="126" y2="38" stroke={color} strokeWidth="2.5" />
          <circle cx="94" cy="38" r="5.5" fill={color} />
          <circle cx="126" cy="38" r="5.5" fill={color} />
          <text x="72" y="64" fontSize="10" fontFamily="var(--font-mono)" fill="var(--navy-700)">
            &le; 500 m &middot; 2 h+
          </text>
        </>
      )}

      {type === 'inshore_fishing' && (
        <>
          <path d="M0 0 H220 V20 Q165 26 110 20 T0 22 Z" fill="var(--map-land)" stroke="var(--map-coastline)" strokeWidth="1.2" />
          <path
            d="M0 22 Q55 16 110 20 T220 20 L220 48 Q165 54 110 48 T0 50 Z"
            fill="var(--zone-inshore-fill)"
            stroke="var(--zone-inshore)"
            strokeWidth="1.4"
            strokeDasharray="5 3"
            className="animate-dash-march"
          />
          <polygon points="110,29 118,43 102,43" fill={color} />
          <text x="128" y="40" fontSize="10" fontFamily="var(--font-mono)" fill="var(--navy-700)">
            Inside 5 NM
          </text>
        </>
      )}
    </svg>
  )
}

export function Detection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || reducedMotion) return

    const ctx = gsap.context(() => {
      const cards = section.querySelectorAll('.detection-card')
      gsap.fromTo(
        cards,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.09,
          ease: 'power3.out',
          scrollTrigger: { trigger: section, start: 'top 76%', once: true },
        }
      )
    }, section)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="detection"
      ref={sectionRef}
      aria-labelledby="detection-heading"
      className="border-b border-[var(--blue-200)] bg-[var(--blue-50)] py-16 sm:py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--blue-600)]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--blue-600)]"
                aria-hidden="true"
              />
              Detection Rules
            </p>
            <h2
              id="detection-heading"
              className="mt-2.5 text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[var(--navy-900)] sm:text-[42px]"
            >
              Four published{' '}
              <span className="text-[var(--blue-600)]">detection rules.</span>
            </h2>
          </div>
          <p className="max-w-md text-[14px] leading-relaxed text-[var(--ink-600)]">
            Each alert uses its own clear shape, a simple published rule, and a neutral <strong className="text-[var(--navy-700)]">For review</strong> badge.
          </p>
        </div>

        <ul className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {PRIMARY_DETECTION_TYPES.map((type) => {
            const spec = EVENT_STYLES[type]
            return (
              <li
                key={type}
                className="detection-card flex flex-col justify-between rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] p-4 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--blue-500)] hover:shadow-[var(--shadow-float)] sm:p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--blue-200)] bg-[var(--blue-50)]">
                      <EventMarkerIcon type={type} size={20} />
                    </span>
                    <ForReviewChip />
                  </div>

                  <div className="mt-4">
                    <RuleTrajectoryGraphic type={type} />
                  </div>

                  <h3 className="mt-4 text-[17px] font-bold text-[var(--navy-900)]">
                    {spec.label}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-600)]">
                    {spec.ruleSummary}.
                  </p>
                </div>

                <div className="mt-5 border-t border-[var(--blue-200)] pt-3 font-mono text-[12px] text-[var(--ink-500)]">
                  {spec.citation}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
