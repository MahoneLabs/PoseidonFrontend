import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Icon } from '@iconify/react'
import lagosImg from '../assets/images/ports/apapa.jpg'
import apapaImg from '../assets/images/ports/tin-can.jpg'
import tinCanImg from '../assets/images/ports/onne.jpg'
import lekkiImg from '../assets/images/ports/lekki.jpg'
import escravosImg from '../assets/images/ports/escravos.jpg'
import bonnyImg from '../assets/images/ports/bonny.jpg'
import onneImg from '../assets/images/ports/qua-iboe.jpg'
import quaIboeImg from '../assets/images/hero-cargo-ocean.jpg'
import calabarImg from '../assets/images/cta-ocean-surface.jpg'
import { ICONS } from '../lib/icons'
import { NIGERIAN_PLACES } from '../assets/nigeriaGeo'
import { useLandingStore } from '../state/useLandingStore'

const PORT_IMAGES: Record<string, string> = {
  lagos: lagosImg,
  apapa: apapaImg,
  'tin-can': tinCanImg,
  lekki: lekkiImg,
  escravos: escravosImg,
  bonny: bonnyImg,
  onne: onneImg,
  'qua-iboe': quaIboeImg,
  calabar: calabarImg,
}

gsap.registerPlugin(ScrollTrigger)

const PILLARS = [
  {
    icon: ICONS.server,
    title: 'Hosted in Nigeria',
    body: 'Can run on Galaxy Backbone or in a Lagos data centre so national data stays in Nigeria.',
  },
  {
    icon: ICONS.scale,
    title: 'Nigerian law built in',
    body: 'Includes the 5 nautical mile coastal fishing zone from Nigeria’s Sea Fisheries Regulations 1992.',
  },
  {
    icon: ICONS.lock,
    title: 'Privacy built in',
    body: 'Follows the Nigeria Data Protection Act 2023 and never displays crew or personal owner details.',
  },
  {
    icon: ICONS.mic,
    title: 'Voice & control-room ready',
    body: 'Ask or command by voice, enlarge the map full screen, and hear answers explained aloud.',
  },
]

export function BuiltForNigeria() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const [selectedPort, setSelectedPort] = useState('lagos')
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const portObj = NIGERIAN_PLACES.find((p) => p.id === selectedPort) ?? NIGERIAN_PLACES[0]

  useEffect(() => {
    const section = sectionRef.current
    if (!section || reducedMotion) return

    const ctx = gsap.context(() => {
      const items = section.querySelectorAll('.nigeria-reveal')
      gsap.fromTo(
        items,
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: { trigger: section, start: 'top 76%', once: true },
        }
      )
    }, section)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="nigeria"
      ref={sectionRef}
      aria-labelledby="nigeria-heading"
      className="border-t border-[var(--blue-200)] bg-[var(--blue-50)] py-16 sm:py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Centered Header */}
        <div className="nigeria-reveal mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--blue-600)]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--blue-600)]"
              aria-hidden="true"
            />
            Coverage
          </p>
          <h2
            id="nigeria-heading"
            className="mt-2.5 text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[var(--navy-900)] sm:text-[42px]"
          >
            Built for Nigerian{' '}
            <span className="text-[var(--blue-600)]">waters and ports.</span>
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--ink-600)] sm:text-[16px]">
            Coverage across Nigeria&apos;s coastline, major ports, and offshore terminals, from Lagos and Lekki to Escravos, Bonny, and Calabar.
          </p>
        </div>

        {/* Main Bento Card: Photo + Interactive Port Explorer */}
        <div className="nigeria-reveal mt-8 overflow-hidden rounded-[18px] border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-float)] sm:mt-12 sm:rounded-[20px]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Dynamic Port Photo (changes smoothly when clicking any port pill) */}
            <div className="relative overflow-hidden bg-[var(--navy-900)] lg:col-span-7">
              <img
                key={portObj.id}
                src={PORT_IMAGES[portObj.id] ?? lekkiImg}
                alt={`${portObj.name}: ${portObj.role}`}
                className="animate-toast-enter h-[220px] w-full object-cover sm:h-[340px] lg:h-full"
              />
              <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-[var(--white)]/20 bg-[var(--navy-900-glass)] px-3 py-1 text-[11.5px] font-bold text-[var(--white)] backdrop-blur-md sm:left-4 sm:top-4 sm:text-[12px]">
                {portObj.name}
              </div>
            </div>

            {/* Right Interactive Port Panel */}
            <div className="flex flex-col justify-between p-4 sm:p-8 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-500)] sm:text-[12px]">
                    Active Hub
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--blue-100)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--navy-700)] sm:px-3 sm:py-1 sm:text-[12px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" aria-hidden="true" />
                    Monitored hub
                  </span>
                </div>

                {/* Selected Port Spotlight */}
                <div className="mt-3.5 rounded-[14px] border border-[var(--blue-200)] bg-[var(--navy-900)] p-4 text-[var(--white)] sm:mt-4 sm:p-5">
                  <div className="flex items-center gap-2 text-[var(--blue-300)]">
                    <Icon icon={ICONS.mapPin} width={15} height={15} aria-hidden="true" />
                    <span className="font-mono text-[11.5px] tabular-nums sm:text-[12px]">
                      {portObj.lat.toFixed(2)}°N, {portObj.lon.toFixed(2)}°E
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-[20px] font-extrabold text-[var(--white)] sm:text-[22px]">
                    {portObj.name}
                  </h3>
                  <p className="mt-1 text-[13.5px] text-[var(--blue-100)]/85 sm:text-[14px]">
                    {portObj.role}
                  </p>
                </div>

                {/* 9 Nigerian Maritime Hubs Selector */}
                <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-500)] sm:mt-5 sm:text-[12px]">
                  9 Nigerian ports &amp; terminals included
                </p>
                <div
                  className="mt-2 flex flex-wrap gap-1.5 sm:mt-2.5"
                  role="group"
                  aria-label="Nigerian maritime ports and terminals covered"
                >
                  {NIGERIAN_PLACES.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => setSelectedPort(place.id)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition-all duration-150 sm:px-3 sm:py-1.5 sm:text-[12px] ${
                        selectedPort === place.id
                          ? 'border-[var(--blue-600)] bg-[var(--blue-600)] text-[var(--white)]'
                          : 'border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)] hover:bg-[var(--blue-100)]'
                      }`}
                    >
                      {place.name}
                    </button>
                  ))}
                </div>
              </div>

              <p className="mt-5 border-t border-[var(--blue-200)] pt-3 text-[11.5px] text-[var(--ink-500)] sm:mt-6 sm:pt-3.5 sm:text-[12px]">
                EEZ boundary is indicative, not a legal boundary.
              </p>
            </div>
          </div>
        </div>

        {/* 4 Clean Deployment Pillars Row */}
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((item) => (
            <li
              key={item.title}
              className="nigeria-reveal rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] p-5 shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[var(--blue-500)]"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--blue-100)] text-[var(--navy-700)]">
                <Icon icon={item.icon} width={18} height={18} aria-hidden="true" />
              </span>
              <h3 className="mt-3.5 text-[16px] font-bold text-[var(--navy-900)]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ink-600)]">
                {item.body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
