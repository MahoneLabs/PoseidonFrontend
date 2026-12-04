import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Icon } from '@iconify/react'
import { SplitText } from '../components/SplitText'
import { ICONS } from '../lib/icons'
import { useLandingStore } from '../state/useLandingStore'

gsap.registerPlugin(ScrollTrigger)

const ROLES = [
  {
    icon: ICONS.ship,
    role: 'Fisheries monitoring officer',
    need: 'Spot trawling patterns inside the 5 NM artisanal inshore corridor and export a cited shift briefing.',
  },
  {
    icon: ICONS.anchor,
    role: 'Revenue or cabotage analyst',
    need: 'Verify port calls, anchorage durations, and offshore transfers across Nigerian terminals without writing SQL.',
  },
  {
    icon: ICONS.radar,
    role: 'Command-centre analyst',
    need: 'Triage AIS gaps and offshore loitering events on a single linked chart and table in under ten seconds.',
  },
  {
    icon: ICONS.compass,
    role: 'Security or operations manager',
    need: 'Review offshore encounters near Escravos, Bonny, or Qua Iboe with full auditability for insurers and operators.',
  },
  {
    icon: ICONS.bookOpen,
    role: 'Maritime researcher',
    need: 'Query open Global Fishing Watch datasets across the Nigerian EEZ with transparent thresholds and licences.',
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
          scrollTrigger: {
            trigger: section,
            start: 'top 78%',
            once: true,
          },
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
      className="relative z-10 bg-[var(--blue-50)] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="section-label">Who It&apos;s For</p>
          <SplitText
            as="h2"
            text="Designed for the people watching Nigeria's waters every day."
            className="mt-2.5 text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--navy-700)] sm:text-[38px]"
          />
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ROLES.map((item) => (
            <li
              key={item.role}
              className="audience-card group rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] p-6 shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-1 hover:border-[var(--blue-500)] hover:shadow-[var(--shadow-float)]"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--blue-200)] bg-[var(--blue-100)] text-[var(--navy-700)] transition-colors group-hover:bg-[var(--blue-600)] group-hover:text-[var(--white)]">
                <Icon icon={item.icon} width={20} height={20} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-[17px] font-bold text-[var(--navy-900)]">
                {item.role}
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--ink-600)]">
                {item.need}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
