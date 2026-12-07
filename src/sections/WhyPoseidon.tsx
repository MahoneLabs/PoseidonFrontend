import { useEffect, useState } from 'react'
import { Icon } from '@iconify/react'
import { LogoMark } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { useLandingStore } from '../state/useLandingStore'

const CHAT_MESSAGES = [
  {
    id: 'm1',
    sender: 'Ops Desk',
    text: 'Which trawlers fished within 5 NM of Lekki last month? Still waiting on the report.',
    time: '08:14',
    align: 'left' as const,
  },
  {
    id: 'm2',
    sender: 'Duty Analyst',
    text: 'I have 3,400 ship rows in this spreadsheet. Which vessel turned off its tracker near Escravos??',
    time: '08:19',
    align: 'right' as const,
  },
  {
    id: 'm3',
    sender: 'Command Centre',
    text: 'Need a verified brief before the 09:00 UTC review. Where did that number come from?',
    time: '08:26',
    align: 'left' as const,
  },
  {
    id: 'm4',
    sender: 'Fisheries Officer',
    text: 'Did anyone check the 5 NM coastal boundary from the 1992 regulations?',
    time: '08:31',
    align: 'left' as const,
  },
  {
    id: 'm5',
    sender: 'Port Desk',
    text: 'Still waiting on the map screenshot… meeting starts in 5 minutes',
    time: '08:55',
    align: 'left' as const,
  },
]

const POSEIDON_STEPS = [
  {
    id: 's1',
    icon: ICONS.search,
    title: 'Asked in plain English',
    subtitle: 'Ships with tracker off, last 90 days',
  },
  {
    id: 's2',
    icon: ICONS.ship,
    title: 'Flagged for review',
    subtitle: 'Tracker off 14 h, 63 NM from shore',
  },
  {
    id: 's3',
    icon: ICONS.mapPin,
    title: 'Map & list linked',
    subtitle: 'Click any ship to view on map',
  },
  {
    id: 's4',
    icon: ICONS.database,
    title: 'Sources attached',
    subtitle: 'Global Fishing Watch · 1992 Regs',
  },
  {
    id: 's5',
    icon: ICONS.fileText,
    title: 'Briefing ready · UTC',
    subtitle: 'Every fact linked to its record',
  },
]

function WithoutPoseidonPhone({
  visibleCount,
  isTyping,
  unreadCount,
}: {
  visibleCount: number
  isTyping: boolean
  unreadCount: number
}) {
  const shownMessages = CHAT_MESSAGES.slice(0, visibleCount)

  return (
    <div className="relative w-[264px] max-w-[86vw] rounded-[2.6rem] border-[10px] border-[var(--ink-900)] bg-[var(--ink-900)] shadow-[var(--shadow-float)] grayscale-[25%] lg:w-[280px]">
      {/* Speaker notch */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1.5 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-[var(--ink-900)]"
      />

      <div className="relative flex h-[500px] flex-col overflow-hidden rounded-[2rem] bg-[var(--blue-50)] text-[var(--ink-900)] sm:h-[560px]">
        {/* Chat header */}
        <div className="flex items-center gap-2.5 border-b border-[var(--blue-200)] bg-[var(--white)] px-3 pb-2.5 pt-9">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--blue-100)] text-[var(--ink-600)]">
            <Icon icon={ICONS.ship} width={15} height={15} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-bold text-[var(--ink-900)]">
              Ops &amp; Ship Reports
            </p>
            <p className="truncate text-[10px] font-semibold text-[var(--blue-600)]">
              {isTyping ? 'Analyst is typing…' : 'Ops Desk, Command, +14 more'}
            </p>
          </div>
          <span className="rounded-full bg-[var(--danger)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--white)] tabular-nums">
            {unreadCount}
          </span>
        </div>

        {/* Live animated messages feed (bottom-anchored like real chat) */}
        <div className="flex flex-1 flex-col justify-end gap-1.5 overflow-hidden px-2.5 py-3">
          <p className="mx-auto mb-1 rounded-md bg-[var(--white)] px-2 py-0.5 text-[9px] font-semibold text-[var(--ink-500)] shadow-xs">
            TODAY &middot; UTC
          </p>

          {shownMessages.map((msg) => (
            <div
              key={msg.id}
              className={`animate-toast-enter max-w-[85%] rounded-lg px-2.5 py-1.5 text-[11px] leading-snug shadow-xs ${
                msg.align === 'right'
                  ? 'self-end rounded-tr-none border border-[var(--blue-200)] bg-[var(--blue-100)] text-[var(--navy-900)]'
                  : 'self-start rounded-tl-none border border-[var(--blue-200)] bg-[var(--white)] text-[var(--ink-900)]'
              }`}
            >
              {msg.align === 'left' && (
                <p className="text-[9px] font-bold text-[var(--blue-600)]">{msg.sender}</p>
              )}
              <p>{msg.text}</p>
              <p className="mt-0.5 text-right font-mono text-[8px] text-[var(--ink-500)]">
                {msg.time}
              </p>
            </div>
          ))}

          {/* Live bouncing typing indicator */}
          {isTyping && (
            <div
              aria-hidden="true"
              className="animate-toast-enter flex gap-1 self-start rounded-lg rounded-tl-none border border-[var(--blue-200)] bg-[var(--white)] px-3 py-2.5 shadow-xs"
            >
              <span className="typing-dot-1 h-1.5 w-1.5 rounded-full bg-[var(--ink-500)]" />
              <span className="typing-dot-2 h-1.5 w-1.5 rounded-full bg-[var(--ink-500)]" />
              <span className="typing-dot-3 h-1.5 w-1.5 rounded-full bg-[var(--ink-500)]" />
            </div>
          )}
        </div>

        {/* Bottom message input bar */}
        <div className="flex items-center gap-1.5 border-t border-[var(--blue-200)] bg-[var(--blue-50)] px-2.5 py-2.5">
          <div className="flex flex-1 items-center rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-3 py-1.5 text-[10px] text-[var(--ink-500)]">
            Message
          </div>
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--ink-600)] text-[var(--white)]">
            <Icon icon={ICONS.arrowRight} width={12} height={12} aria-hidden="true" />
          </span>
        </div>
      </div>
    </div>
  )
}

function WithPoseidonPhone({ completedSteps }: { completedSteps: number }) {
  const total = POSEIDON_STEPS.length
  const pct = Math.min(100, Math.round((completedSteps / total) * 100))
  const isDone = completedSteps >= total

  return (
    <div className="relative w-[264px] max-w-[86vw] rounded-[2.6rem] border-[10px] border-[var(--navy-900)] bg-[var(--navy-900)] shadow-[var(--shadow-float)] lg:w-[280px]">
      {/* Speaker notch */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1.5 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-[var(--navy-900)]"
      />

      <div className="relative flex h-[500px] flex-col overflow-hidden rounded-[2rem] bg-[var(--blue-50)] text-[var(--navy-900)] sm:h-[560px]">
        {/* Deep navy app header */}
        <div className="bg-[var(--navy-900)] px-4 pb-4 pt-9 text-[var(--white)]">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--blue-600)]">
              <LogoMark size={20} variant="white" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-bold">Briefing #R-014</p>
              <p className="truncate text-[10px] text-[var(--blue-300)]">
                Nigerian waters &middot; Last 90 days
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--navy-700)] px-2 py-0.5 text-[9px] font-bold text-[var(--blue-100)]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--success)]" />
              Live
            </span>
          </div>

          {/* Smooth progress bar */}
          <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-[var(--white)]/15">
            <div
              className="h-full rounded-full bg-[var(--blue-500)] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[9px] font-semibold text-[var(--blue-300)]">
            {isDone ? 'Completed · Ready to share' : `Step ${Math.min(total, completedSteps + 1)} of ${total}`}
          </p>
        </div>

        {/* 5 Live Stepper Rows */}
        <ol className="flex-1 space-y-1.5 px-3 py-3">
          {POSEIDON_STEPS.map((step, idx) => {
            const done = idx < completedSteps
            const active = idx === completedSteps && !isDone

            return (
              <li
                key={step.id}
                className={`flex items-center gap-2.5 rounded-2xl border p-2 transition-all duration-300 ${
                  active
                    ? 'border-[var(--blue-500)] bg-[var(--white)] shadow-xs'
                    : done
                      ? 'border-[var(--blue-200)] bg-[var(--white)]'
                      : 'border-[var(--blue-200)]/60 bg-[var(--white)]/60 opacity-55'
                }`}
              >
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl transition-colors ${
                    done
                      ? 'bg-[var(--blue-100)] text-[var(--navy-700)]'
                      : active
                        ? 'bg-[var(--navy-900)] text-[var(--white)]'
                        : 'bg-[var(--blue-50)] text-[var(--ink-500)]'
                  }`}
                >
                  <Icon icon={step.icon} width={14} height={14} aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-bold text-[var(--navy-900)]">
                    {step.title}
                  </p>
                  <p className="truncate text-[9px] text-[var(--ink-500)]">
                    {step.subtitle}
                  </p>
                </div>

                <span className="grid h-4 w-4 shrink-0 place-items-center">
                  {done ? (
                    <span className="animate-toast-enter grid h-4 w-4 place-items-center rounded-full bg-[var(--success)] text-[var(--white)]">
                      <Icon icon={ICONS.check} width={10} height={10} aria-hidden="true" />
                    </span>
                  ) : active ? (
                    <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[var(--blue-500)]" />
                  ) : (
                    <span className="h-3.5 w-3.5 rounded-full border border-[var(--blue-200)]" />
                  )}
                </span>
              </li>
            )
          })}
        </ol>

        {/* Bottom completion banner (appears when all 5 steps complete) */}
        <div className="h-[68px] px-3 pb-3">
          {isDone && (
            <div className="animate-toast-enter flex items-center gap-2.5 rounded-2xl bg-[var(--blue-600)] p-2.5 text-[var(--white)] shadow-md">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[var(--white)]/20">
                <Icon icon={ICONS.download} width={14} height={14} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-bold">Briefing #R-014 ready for PDF</p>
                <p className="truncate text-[9px] text-[var(--blue-100)]">
                  All sources and UTC times included
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function WhyPoseidon() {
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const [mobileTab, setMobileTab] = useState<'without' | 'with'>('without')

  // Continuous synchronized playback tick (0..11) driving both animated phones
  const [tick, setTick] = useState(() => (reducedMotion ? 8 : 1))

  useEffect(() => {
    if (reducedMotion) {
      setTick(8)
      return
    }
    const interval = window.setInterval(() => {
      setTick((prev) => (prev + 1) % 12)
    }, 1150)
    return () => window.clearInterval(interval)
  }, [reducedMotion])

  // Derive left chat state from tick
  // tick 0..1: 1 msg + typing; 2..3: 2 msgs + typing; 4..5: 3 msgs; 6..7: 4 msgs; 8..11: 5 msgs (hold)
  const visibleChatCount = Math.min(CHAT_MESSAGES.length, Math.floor(tick / 2) + 1)
  const isChatTyping = !reducedMotion && tick < 9 && tick % 2 === 1
  const unreadCount = 142 + visibleChatCount

  // Derive right Poseidon steps from tick (fills 1 -> 5 and holds Completed banner)
  const completedSteps = Math.min(POSEIDON_STEPS.length, Math.floor((tick + 1) / 2))

  return (
    <section
      id="why-poseidon"
      aria-labelledby="why-poseidon-heading"
      className="bg-[var(--white)] py-16 sm:py-24 lg:py-32"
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
            className="mt-2.5 text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[var(--navy-900)] sm:mt-3 sm:text-[46px] sm:leading-[1.1]"
          >
            Maritime teams deserve
            <br />
            better than{' '}
            <span className="text-[var(--blue-600)]">raw spreadsheets.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-[var(--ink-500)] sm:text-[16px]">
            Spreadsheets, busy chat groups, and manual map checks can follow a few ships. They can&apos;t watch Nigeria&apos;s entire coastline.
          </p>
        </div>

        {/* DESKTOP & TABLET: Side-by-side tilted animated phones with center VS badge */}
        <div className="mt-14 hidden items-start justify-center gap-5 md:flex lg:gap-12">
          {/* Left Phone */}
          <div className="flex flex-col items-center">
            <div className="-rotate-6 transition-transform duration-300 hover:rotate-0">
              <WithoutPoseidonPhone
                visibleCount={visibleChatCount}
                isTyping={isChatTyping}
                unreadCount={unreadCount}
              />
            </div>
            <p className="mt-10 flex items-center justify-center gap-2 text-[14px] font-semibold text-[var(--danger)]">
              <span
                className="grid h-5 w-5 place-items-center rounded-full bg-[var(--danger)]/15"
                aria-hidden="true"
              >
                <Icon icon={ICONS.x} width={12} height={12} />
              </span>
              Without Poseidon: hours lost across raw files
            </p>
          </div>

          {/* Center VS Badge */}
          <span
            aria-hidden="true"
            className="relative z-10 mt-60 -mx-4 grid h-14 w-14 shrink-0 place-items-center rounded-full border border-[var(--blue-200)] bg-[var(--white)] text-[14px] font-bold text-[var(--navy-900)] shadow-[var(--shadow-float)] ring-8 ring-[var(--white)]/70"
          >
            vs
          </span>

          {/* Right Phone */}
          <div className="flex flex-col items-center">
            <div className="rotate-6 transition-transform duration-300 hover:rotate-0">
              <WithPoseidonPhone completedSteps={completedSteps} />
            </div>
            <p className="mt-10 flex items-center justify-center gap-2 text-[14px] font-semibold text-[var(--success)]">
              <span
                className="grid h-5 w-5 place-items-center rounded-full bg-[var(--success)] text-[var(--white)]"
                aria-hidden="true"
              >
                <Icon icon={ICONS.check} width={12} height={12} />
              </span>
              With Poseidon: every vessel traceable
            </p>
          </div>
        </div>

        {/* MOBILE: Clean segmented toggle switching between the two animated phones */}
        <div className="mt-10 md:hidden">
          <div className="mx-auto grid max-w-xs grid-cols-2 rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] p-1">
            <button
              type="button"
              aria-pressed={mobileTab === 'without'}
              onClick={() => setMobileTab('without')}
              className={`cursor-pointer rounded-full py-2 text-[13px] font-semibold transition-all ${
                mobileTab === 'without'
                  ? 'bg-[var(--white)] text-[var(--navy-900)] shadow-xs'
                  : 'text-[var(--ink-500)]'
              }`}
            >
              Without Poseidon
            </button>
            <button
              type="button"
              aria-pressed={mobileTab === 'with'}
              onClick={() => setMobileTab('with')}
              className={`cursor-pointer rounded-full py-2 text-[13px] font-semibold transition-all ${
                mobileTab === 'with'
                  ? 'bg-[var(--white)] text-[var(--navy-900)] shadow-xs'
                  : 'text-[var(--ink-500)]'
              }`}
            >
              With Poseidon
            </button>
          </div>

          <div className="mt-8 flex flex-col items-center">
            {mobileTab === 'without' ? (
              <>
                <div className="-rotate-2">
                  <WithoutPoseidonPhone
                    visibleCount={visibleChatCount}
                    isTyping={isChatTyping}
                    unreadCount={unreadCount}
                  />
                </div>
                <p className="mt-6 flex items-center justify-center gap-2 px-2 text-center text-[12.5px] font-semibold text-[var(--danger)] sm:mt-8 sm:text-[13px]">
                  <span
                    className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--danger)]/15"
                    aria-hidden="true"
                  >
                    <Icon icon={ICONS.x} width={12} height={12} />
                  </span>
                  Without Poseidon: hours lost across raw files
                </p>
              </>
            ) : (
              <>
                <div className="rotate-2">
                  <WithPoseidonPhone completedSteps={completedSteps} />
                </div>
                <p className="mt-6 flex items-center justify-center gap-2 px-2 text-center text-[12.5px] font-semibold text-[var(--success)] sm:mt-8 sm:text-[13px]">
                  <span
                    className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--success)] text-[var(--white)]"
                    aria-hidden="true"
                  >
                    <Icon icon={ICONS.check} width={12} height={12} />
                  </span>
                  With Poseidon: every vessel traceable
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
