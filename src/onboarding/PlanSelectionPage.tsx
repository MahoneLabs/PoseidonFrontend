import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { LogoLockup } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { useJoinWaitlistMutation } from '../services/mutations/auth'
import { usePlatformStore, type PoseidonPlan } from '../state/usePlatformStore'
import { showPoseidonToast } from '../utils/toast'

interface PlanCardItem {
  id: PoseidonPlan
  name: string
  status: 'Available now' | 'Coming later'
  description: string
  highlights: string[]
}

const PLAN_CARDS: PlanCardItem[] = [
  {
    id: 'explorer',
    name: 'Explorer',
    status: 'Available now',
    description: 'General Ask Poseidon chat and guided domain previews.',
    highlights: [
      'Ask Poseidon general intelligence',
      'Voice & text conversation',
      'Guided preview access where enabled',
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced User',
    status: 'Coming later',
    description: 'Expanded individual investigations across authorised workspaces.',
    highlights: [
      'Security settings self-checks',
      'Account recovery guidance',
      'Higher daily query limits',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    status: 'Coming later',
    description: 'Full investigation workflows for maritime and cyber analysts.',
    highlights: [
      'Extended Marine & Cyber checks',
      'Incident timelines & briefings',
      'Saved investigation history',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    status: 'Coming later',
    description: 'Organisational controls, team governance, and agency deployment.',
    highlights: [
      'Role-based agency permissions',
      'Control readiness summaries',
      'Dedicated Nigerian hosting options',
    ],
  },
]

/**
 * Website-only Plan Selection screen (Phase 2).
 * Shows 4 cards side by side on desktop and horizontal swipe on mobile.
 * Explorer is the only active plan; others offer idempotent waitlist requests.
 */
export function PlanSelectionPage() {
  const navigate = useNavigate()
  const waitlistedPlans = usePlatformStore((s) => s.waitlistedPlans)
  const joinWaitlistLocal = usePlatformStore((s) => s.joinWaitlist)
  const tourCompleted = usePlatformStore((s) => s.tourCompleted)

  const [pendingPlan, setPendingPlan] = useState<PoseidonPlan | null>(null)
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false)
  const { joinWaitlistMutationAsync } = useJoinWaitlistMutation()

  const goAsExplorer = () => {
    navigate(tourCompleted ? '/workspace' : '/onboarding')
  }

  const handleJoinWaitlist = async (planId: Exclude<PoseidonPlan, 'explorer'>) => {
    if (waitlistedPlans.includes(planId)) {
      setWaitlistSubmitted(true)
      return
    }

    setPendingPlan(planId)
    try {
      await joinWaitlistMutationAsync({ plan: planId })
      joinWaitlistLocal(planId)
      setWaitlistSubmitted(true)
      showPoseidonToast('info', `Added to the ${planId} waitlist. You can continue as Explorer now.`)
    } catch {
      // Error toast handled by useJoinWaitlistMutation
    } finally {
      setPendingPlan(null)
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--blue-50)] text-[var(--ink-900)]">
      <header className="border-b border-[var(--blue-200)] bg-[var(--white)] px-4 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link to="/" aria-label="Poseidon home" className="rounded-lg">
            <LogoLockup variant="light" size={26} />
          </Link>
          <button
            type="button"
            onClick={goAsExplorer}
            className="cursor-pointer text-[13px] font-semibold text-[var(--blue-600)] hover:text-[var(--navy-700)]"
          >
            Continue as Explorer
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--blue-600)]">
            Choose a plan
          </p>
          <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-[-0.025em] text-[var(--navy-900)] sm:text-[38px]">
            Start with Explorer today.
          </h1>
          <p className="mt-2.5 text-[14.5px] text-[var(--ink-600)] sm:text-[15.5px]">
            Explorer is available immediately. Join the waitlist for upcoming individual,
            professional, or enterprise tiers.
          </p>
        </div>

        {/* Desktop: 4 side-by-side cards | Mobile: horizontal swipe */}
        <div className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0">
          {PLAN_CARDS.map((card) => {
            const isExplorer = card.id === 'explorer'
            const isWaitlisted = waitlistedPlans.includes(card.id)
            const isPending = pendingPlan === card.id

            return (
              <section
                key={card.id}
                aria-label={`${card.name} plan`}
                className={`flex w-[82vw] max-w-[300px] shrink-0 snap-center flex-col justify-between rounded-[20px] border p-5 shadow-[var(--shadow-card)] sm:w-[300px] lg:w-auto lg:max-w-none ${
                  isExplorer
                    ? 'border-[var(--blue-600)] bg-[var(--white)] ring-2 ring-[var(--blue-500)]/20'
                    : 'border-[var(--blue-200)] bg-[var(--white)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[18px] font-extrabold text-[var(--navy-900)]">
                      {card.name}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isExplorer
                          ? 'bg-[var(--blue-100)] text-[var(--navy-700)]'
                          : 'bg-[var(--blue-50)] text-[var(--ink-500)]'
                      }`}
                    >
                      {card.status}
                    </span>
                  </div>

                  <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--ink-600)]">
                    {card.description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-[var(--blue-200)] pt-4 text-[13px] text-[var(--ink-900)]">
                    {card.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Icon
                          icon={ICONS.check}
                          width={15}
                          height={15}
                          className="mt-0.5 shrink-0 text-[var(--blue-600)]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  {isExplorer ? (
                    <button
                      type="button"
                      onClick={goAsExplorer}
                      className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--blue-600)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)]"
                    >
                      Continue
                      <Icon icon={ICONS.arrowRight} width={15} height={15} aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isWaitlisted || isPending}
                      onClick={() => handleJoinWaitlist(card.id as Exclude<PoseidonPlan, 'explorer'>)}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-full border px-4 py-2.5 text-[13.5px] font-semibold transition-colors ${
                        isWaitlisted
                          ? 'cursor-default border-[var(--success)]/30 bg-[var(--success)]/10 text-[var(--success)]'
                          : 'cursor-pointer border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)] hover:bg-[var(--blue-100)]'
                      }`}
                    >
                      {isWaitlisted ? (
                        <>
                          <Icon icon={ICONS.check} width={14} height={14} aria-hidden="true" />
                          On waitlist
                        </>
                      ) : isPending ? (
                        'Saving…'
                      ) : (
                        'Join waitlist'
                      )}
                    </button>
                  )}
                </div>
              </section>
            )
          })}
        </div>

        {(waitlistSubmitted || waitlistedPlans.length > 0) && (
          <div className="mt-8 flex flex-col items-center justify-center gap-3 rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] p-4 text-center shadow-[var(--shadow-card)] sm:flex-row sm:justify-between sm:text-left">
            <p className="text-[13.5px] font-medium text-[var(--ink-900)]">
              Your waitlist request is saved. You can start exploring Poseidon right away.
            </p>
            <button
              type="button"
              onClick={goAsExplorer}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--blue-600)] px-5 py-2 text-[13px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)]"
            >
              Continue as Explorer
              <Icon icon={ICONS.arrowRight} width={14} height={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
