import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Icon } from '@iconify/react'
import { ICONS } from '../lib/icons'
import { useLandingStore } from '../state/useLandingStore'

gsap.registerPlugin(ScrollTrigger)

const USER_EXAMPLES = [
  {
    role: 'Fisheries officer',
    question: '"Which trawlers fished within 5 nautical miles of the coast in October?"',
    outcome: 'Gets a clear map and a list of vessels she can act on right away.',
  },
  {
    role: 'Command-centre analyst',
    question: '"Which vessels switched off their tracker inside our waters in the last 90 days?"',
    outcome: 'Sees each gap, how long it lasted, and how far offshore it started.',
  },
]

const ROLES = [
  {
    icon: ICONS.ship,
    role: 'Fisheries monitoring officer',
    org: 'Federal Department of Fisheries, Lagos',
    need: 'Find industrial vessels fishing inside the 5 NM inshore zone and support the regional vessel-registry.',
  },
  {
    icon: ICONS.radar,
    role: 'Command-centre analyst',
    org: 'NIMASA Deep Blue C4i',
    need: 'Decide which flagged contacts deserve a closer look from a drone or patrol ship.',
  },
  {
    icon: ICONS.anchor,
    role: 'Revenue or cabotage analyst',
    org: 'NIMASA',
    need: 'Check port calls and vessel movements against levy and cabotage records.',
  },
  {
    icon: ICONS.compass,
    role: 'Security or operations manager',
    org: 'Offshore operators, insurers',
    need: 'Keep an eye on vessel activity near offshore assets and review incidents.',
  },
  {
    icon: ICONS.bookOpen,
    role: 'Researcher',
    org: 'NIOMR, universities, NGOs',
    need: 'Explore fishing and ocean activity data for independent research and reporting.',
  },
  {
    icon: ICONS.shieldCheck,
    role: 'Government security agency',
    org: 'Nigerian Navy, maritime security & enforcement units',
    need: 'Monitor offshore vessel movements, review flagged patterns, and share verified briefings across agencies.',
  },
]

export function Audience() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || reducedMotion) return

    const ctx = gsap.context(() => {
      const cards = section.querySelectorAll('.audience-card')
      gsap.fromTo(
        cards,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: { trigger: section, start: 'top 78%', once: true },
        }
      )
    }, section)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="audience"
      ref={sectionRef}
      aria-labelledby="audience-heading"
      className="border-t border-[var(--blue-200)] bg-[var(--white)] py-16 sm:py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--blue-600)]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--blue-600)]"
              aria-hidden="true"
            />
            Who it&apos;s for
          </p>
          <h2
            id="audience-heading"
            className="mt-2.5 text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[var(--navy-900)] sm:text-[42px]"
          >
            Built for people who need{' '}
            <span className="text-[var(--blue-600)]">answers about ships at sea.</span>
          </h2>
        </div>

        {/* Real-world question examples */}
        <div className="mt-8 grid grid-cols-1 gap-3.5 sm:mt-10 sm:gap-4 md:grid-cols-2">
          {USER_EXAMPLES.map((ex) => (
            <div
              key={ex.role}
              className="audience-card rounded-[16px] border border-[var(--blue-200)] bg-[var(--blue-50)] p-4 sm:p-5"
            >
              <span className="inline-flex rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-3 py-1 text-[11.5px] font-bold text-[var(--navy-700)] sm:text-[12px]">
                {ex.role}
              </span>
              <p className="mt-2.5 text-[15px] font-bold leading-snug text-[var(--navy-900)] sm:mt-3 sm:text-[16px]">
                {ex.question}
              </p>
              <p className="mt-1.5 text-[13.5px] text-[var(--ink-600)] sm:mt-2 sm:text-[14px]">
                {ex.outcome}
              </p>
            </div>
          ))}
        </div>

        {/* Role Cards */}
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {ROLES.map((item) => (
            <li
              key={item.role}
              className="audience-card flex flex-col justify-between rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--blue-500)] hover:shadow-[var(--shadow-float)] sm:p-6"
            >
              <div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--blue-200)] bg-[var(--blue-100)] text-[var(--navy-700)]">
                  <Icon icon={item.icon} width={20} height={20} aria-hidden="true" />
                </span>

                <h3 className="mt-4 text-[17px] font-bold text-[var(--navy-900)]">
                  {item.role}
                </h3>
                <p className="mt-0.5 text-[13px] font-semibold text-[var(--blue-600)]">
                  {item.org}
                </p>
                <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--ink-600)]">
                  {item.need}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
