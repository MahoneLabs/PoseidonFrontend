import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Icon } from '@iconify/react'
import { LogoMark } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { useLandingStore } from '../state/useLandingStore'

gsap.registerPlugin(ScrollTrigger)

const WITHOUT_MESSAGES = [
  {
    sender: 'Ops Desk',
    text: 'Which trawlers fished within 5 nautical miles of Lekki last week? Still waiting on the report.',
    time: '08:14 UTC',
    align: 'left' as const,
  },
  {
    sender: 'Duty Analyst',
    text: 'I have 3,400 ship rows in this spreadsheet — which vessel turned off its tracker near Escravos??',
    time: '08:19 UTC',
    align: 'right' as const,
  },
  {
    sender: 'Command Centre',
    text: 'Need a verified brief before the 09:00 UTC meeting. Where did that number come from?',
    time: '08:26 UTC',
    align: 'left' as const,
  },
  {
    sender: 'Fisheries Officer',
    text: 'Did anyone check the 5 NM coastal boundary from the 1992 regulations?',
    time: '08:31 UTC',
    align: 'left' as const,
  },
]

const WITH_STEPS = [
  {
    icon: ICONS.search,
    title: 'Asked in plain English',
    subtitle: 'Ships with tracker off, last 90 days',
    highlighted: false,
  },
  {
    icon: ICONS.ship,
    title: 'Flagged for review',
    subtitle: 'Tracker off 14 h, 63 NM from shore',
    highlighted: false,
  },
  {
    icon: ICONS.mapPin,
    title: 'Map & list linked',
    subtitle: 'Click any ship to see it on the map',
    highlighted: true,
  },
  {
    icon: ICONS.fileText,
    title: 'Briefing ready (UTC)',
    subtitle: 'Every fact linked · PDF ready',
    highlighted: false,
  },
]

export function WhyPoseidon() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const leftFrameRef = useRef<HTMLDivElement | null>(null)
  const rightFrameRef = useRef<HTMLDivElement | null>(null)
  const progressFillRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const isMobile = useLandingStore((s) => s.isMobile)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || reducedMotion) return

    const ctx = gsap.context(() => {
      // Smoothly tilt and bring the two device mockups into focus on scroll
      if (leftFrameRef.current && rightFrameRef.current && !isMobile) {
        gsap.fromTo(
          leftFrameRef.current,
          { y: 48, rotate: -8, opacity: 0 },
          {
            y: 0,
            rotate: -3,
            opacity: 1,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: { trigger: section, start: 'top 72%', once: true },
          }
        )
        gsap.fromTo(
          rightFrameRef.current,
          { y: 48, rotate: 8, opacity: 0 },
          {
            y: 0,
            rotate: 3,
            opacity: 1,
            duration: 1,
            delay: 0.12,
            ease: 'power3.out',
            scrollTrigger: { trigger: section, start: 'top 72%', once: true },
          }
        )
      }

      // Stagger left chat messages
      const bubbles = section.querySelectorAll('.without-msg')
      gsap.fromTo(
        bubbles,
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.5,
          stagger: 0.14,
          delay: 0.25,
          ease: 'power2.out',
          scrollTrigger: { trigger: section, start: 'top 68%', once: true },
        }
      )

      // Animate right Poseidon step progress bar & checkmarks sequentially
      if (progressFillRef.current) {
        gsap.fromTo(
          progressFillRef.current,
          { scaleX: 0.15 },
          {
            scaleX: 1,
            duration: 1.25,
            delay: 0.3,
            ease: 'power3.out',
            scrollTrigger: { trigger: section, start: 'top 68%', once: true },
          }
        )
      }

      const steps = section.querySelectorAll('.with-step-card')
      gsap.fromTo(
        steps,
        { x: 16, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.14,
          delay: 0.35,
          ease: 'power3.out',
          scrollTrigger: { trigger: section, start: 'top 68%', once: true },
        }
      )
    }, section)

    return () => ctx.revert()
  }, [reducedMotion, isMobile])

  return (
    <section
      id="why-poseidon"
      ref={sectionRef}
      aria-labelledby="why-poseidon-heading"
      className="bg-[var(--white)] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Centered Header */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--blue-600)]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--blue-600)]"
              aria-hidden="true"
            />
            Why Poseidon
          </p>
          <h2
            id="why-poseidon-heading"
            className="mt-3 text-[32px] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--navy-900)] sm:text-[46px]"
          >
            Maritime analysts deserve
            <br />
            better than{' '}
            <span className="text-[var(--blue-600)]">raw spreadsheets.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-[var(--ink-500)] sm:text-[16px]">
            Spreadsheets, busy chat groups, and manual map checks can follow a few ships. They can&apos;t watch Nigeria&apos;s entire coastline.
          </p>
        </div>

        {/* Comparison Mockups: Without vs With */}
        <div className="mt-14 flex flex-col items-center justify-center gap-10 lg:flex-row lg:items-center lg:gap-10">
          {/* LEFT: Without Poseidon */}
          <div className="flex w-full max-w-[330px] flex-col items-center">
            <div
              ref={leftFrameRef}
              className="flex h-[548px] w-full flex-col overflow-hidden rounded-[34px] border-[8px] border-[var(--ink-900)] bg-[var(--blue-50)] shadow-[var(--shadow-float)] transition-transform duration-300 lg:-rotate-3 lg:hover:rotate-0"
            >
              {/* Top speaker notch */}
              <div className="flex justify-center bg-[var(--white)] pt-2.5 pb-1">
                <span className="h-4 w-20 rounded-full bg-[var(--ink-900)]" aria-hidden="true" />
              </div>

              {/* Chat/Ops header */}
              <div className="flex items-center justify-between border-b border-[var(--blue-200)] bg-[var(--white)] px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-[var(--ink-900)]">
                    Ops &amp; Ship Reports...
                  </p>
                  <p className="text-[11px] text-[var(--ink-500)]">Analyst is typing...</p>
                </div>
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--danger)] px-1.5 text-[11px] font-bold text-[var(--white)]">
                  142
                </span>
              </div>

              {/* Scattered messages + animated typing bubble */}
              <div className="flex-1 space-y-2.5 overflow-hidden p-3.5">
                {WITHOUT_MESSAGES.map((msg) => (
                  <div
                    key={msg.time}
                    className={`without-msg max-w-[88%] rounded-[12px] border p-2.5 text-[12px] leading-snug ${
                      msg.align === 'right'
                        ? 'ml-auto border-[var(--blue-200)] bg-[var(--blue-100)] text-[var(--navy-900)]'
                        : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--ink-900)]'
                    }`}
                  >
                    <p className="text-[11px] font-bold text-[var(--ink-500)]">{msg.sender}</p>
                    <p className="mt-0.5">{msg.text}</p>
                    <p className="mt-1 text-right font-mono text-[10px] text-[var(--ink-500)]">
                      {msg.time}
                    </p>
                  </div>
                ))}

                {/* Live typing indicator bubble */}
                <div
                  aria-hidden="true"
                  className="inline-flex items-center gap-1 rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] px-3 py-2"
                >
                  <span className="typing-dot-1 h-1.5 w-1.5 rounded-full bg-[var(--ink-500)]" />
                  <span className="typing-dot-2 h-1.5 w-1.5 rounded-full bg-[var(--ink-500)]" />
                  <span className="typing-dot-3 h-1.5 w-1.5 rounded-full bg-[var(--ink-500)]" />
                </div>
              </div>

              {/* Fake input bar */}
              <div className="flex items-center justify-between border-t border-[var(--blue-200)] bg-[var(--white)] px-3.5 py-2.5">
                <span className="text-[12px] text-[var(--ink-500)]">Type a ship name...</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ink-500)] text-[var(--white)]">
                  <Icon icon={ICONS.arrowRight} width={13} height={13} aria-hidden="true" />
                </span>
              </div>
            </div>

            <p className="mt-6 inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--danger)]">
              <span
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--danger)]/15 text-[var(--danger)]"
                aria-hidden="true"
              >
                <Icon icon={ICONS.x} width={12} height={12} />
              </span>
              Without Poseidon — hours lost across raw files
            </p>
          </div>

          {/* CENTER: VS Pill */}
          <div
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--white)] text-[13px] font-bold text-[var(--ink-600)] shadow-[var(--shadow-card)]"
          >
            vs
          </div>

          {/* RIGHT: With Poseidon */}
          <div className="flex w-full max-w-[330px] flex-col items-center">
            <div
              ref={rightFrameRef}
              className="flex h-[548px] w-full flex-col overflow-hidden rounded-[34px] border-[8px] border-[var(--ink-900)] bg-[var(--white)] shadow-[var(--shadow-float)] transition-transform duration-300 lg:rotate-3 lg:hover:rotate-0"
            >
              {/* Top speaker notch on navy header */}
              <div className="bg-[var(--navy-900)] px-4 pt-2.5 pb-4 text-[var(--white)]">
                <div className="flex justify-center pb-3">
                  <span className="h-4 w-20 rounded-full bg-[var(--ink-900)]" aria-hidden="true" />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <LogoMark size={28} />
                    <div>
                      <p className="text-[13px] font-bold leading-tight">Briefing #R-014</p>
                      <p className="text-[11px] text-[var(--blue-300)]">
                        Nigerian EEZ &middot; Last 90 days
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--navy-700)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--blue-100)]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--success)]" aria-hidden="true" />
                    Live UTC
                  </span>
                </div>

                {/* Animated step progress bar */}
                <div className="mt-3.5">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--navy-700)]">
                    <div
                      ref={progressFillRef}
                      className="h-full w-full origin-left rounded-full bg-[var(--blue-500)]"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[var(--blue-300)]">Step 4 of 4 &middot; Cited</p>
                </div>
              </div>

              {/* Clean verified steps list */}
              <div className="flex flex-1 flex-col justify-between bg-[var(--blue-50)]/60 p-3.5">
                <div className="space-y-2.5">
                  {WITH_STEPS.map((step) => (
                    <div
                      key={step.title}
                      className={`with-step-card flex items-center justify-between gap-3 rounded-[14px] border p-3 transition-transform duration-200 hover:scale-[1.01] ${
                        step.highlighted
                          ? 'border-[var(--blue-500)] bg-[var(--white)] shadow-[var(--shadow-card)]'
                          : 'border-[var(--blue-200)] bg-[var(--white)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                            step.highlighted
                              ? 'bg-[var(--navy-900)] text-[var(--white)]'
                              : 'bg-[var(--blue-100)] text-[var(--navy-700)]'
                          }`}
                        >
                          <Icon icon={step.icon} width={15} height={15} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-bold text-[var(--navy-900)]">
                            {step.title}
                          </p>
                          <p className="truncate text-[11px] text-[var(--ink-500)]">
                            {step.subtitle}
                          </p>
                        </div>
                      </div>
                      <span
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--success)] text-[var(--white)]"
                        aria-hidden="true"
                      >
                        <Icon icon={ICONS.check} width={12} height={12} />
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] px-3 py-2.5 text-center font-mono text-[11px] font-semibold text-[var(--navy-700)]">
                  Global Fishing Watch &middot; All times UTC
                </div>
              </div>
            </div>

            <p className="mt-6 inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--success)]">
              <span
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--success)] text-[var(--white)]"
                aria-hidden="true"
              >
                <Icon icon={ICONS.check} width={12} height={12} />
              </span>
              With Poseidon — every vessel traceable
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
