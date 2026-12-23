import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { LogoLockup, LogoMark } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { useSaveTourCompletionMutation } from '../services/mutations/auth'
import { usePlatformStore, type PoseidonDomain } from '../state/usePlatformStore'

/**
 * First-visit two-step Explorer tour (PRD §5.3).
 * Step 1: Welcome ("Intelligence across three domains.")
 * Step 2: What interests you? (Marine, Cyber, locked Airspace)
 */
export function OnboardingTourPage() {
  const navigate = useNavigate()
  const completeTour = usePlatformStore((s) => s.completeTour)
  const entitlements = usePlatformStore((s) => s.entitlements)

  const [step, setStep] = useState<1 | 2>(1)
  const [isSaving, setIsSaving] = useState(false)
  const { saveTourMutationAsync } = useSaveTourCompletionMutation()

  const finishTour = async (destinationPath: string, selectedDomain?: PoseidonDomain) => {
    setIsSaving(true)
    completeTour()
    try {
      await saveTourMutationAsync({ completed: true, selectedDomain })
    } catch {
      // Local tour completion remains persisted so user is not blocked if offline/staging
    } finally {
      setIsSaving(false)
      navigate(destinationPath, { replace: true })
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--blue-50)] text-[var(--ink-900)]">
      <header className="border-b border-[var(--blue-200)] bg-[var(--white)] px-4 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link to="/" aria-label="Poseidon home" className="rounded-lg">
            <LogoLockup variant="light" size={26} />
          </Link>
          <span className="font-mono text-[12px] font-bold text-[var(--ink-500)]">
            {step} / 2
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        {step === 1 ? (
          <section
            aria-labelledby="tour-step-1-heading"
            className="w-full max-w-xl rounded-[24px] border border-[var(--blue-200)] bg-[var(--white)] p-6 text-center shadow-[var(--shadow-float)] sm:p-10"
          >
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--blue-200)] bg-[var(--blue-50)]">
              <LogoMark size={26} variant="blue" />
            </span>

            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--blue-600)]">
              1 / 2 · Welcome to Poseidon
            </p>
            <h1
              id="tour-step-1-heading"
              className="mt-2 text-[26px] font-extrabold leading-tight tracking-[-0.025em] text-[var(--navy-900)] sm:text-[32px]"
            >
              Intelligence across three domains.
            </h1>
            <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--ink-600)] sm:text-[15.5px]">
              Poseidon brings <strong>Marine</strong>, <strong>Cyber</strong>, and future{' '}
              <strong>Airspace</strong> intelligence into one workspace — backed by General chat
              and shared voice.
            </p>

            <div className="mt-8 flex flex-col-reverse items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void finishTour('/workspace', 'general')}
                className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-6 py-2.5 text-[14px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-50)]"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--blue-600)] px-7 py-2.5 text-[14px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)]"
              >
                Next
                <Icon icon={ICONS.arrowRight} width={15} height={15} aria-hidden="true" />
              </button>
            </div>
          </section>
        ) : (
          <section
            aria-labelledby="tour-step-2-heading"
            className="w-full max-w-4xl rounded-[24px] border border-[var(--blue-200)] bg-[var(--white)] p-6 shadow-[var(--shadow-float)] sm:p-8"
          >
            <div className="text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--blue-600)]">
                2 / 2 · Choose a starting focus
              </p>
              <h1
                id="tour-step-2-heading"
                className="mt-2 text-[24px] font-extrabold tracking-[-0.025em] text-[var(--navy-900)] sm:text-[30px]"
              >
                What interests you?
              </h1>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Marine Card */}
              <div className="flex flex-col justify-between rounded-[18px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 p-5">
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--blue-200)] bg-[var(--white)] text-[var(--navy-700)]">
                    <Icon icon={ICONS.ship} width={20} height={20} aria-hidden="true" />
                  </span>
                  <h2 className="mt-3.5 text-[17px] font-bold text-[var(--navy-900)]">Marine</h2>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-600)]">
                    Ask about a vessel and replay its reported track.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSaving || !entitlements.marine}
                  onClick={() => void finishTour('/marine', 'marine')}
                  className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--blue-600)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Interested
                  <Icon icon={ICONS.arrowRight} width={14} height={14} aria-hidden="true" />
                </button>
              </div>

              {/* Cyber Card */}
              <div className="flex flex-col justify-between rounded-[18px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 p-5">
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--blue-200)] bg-[var(--white)] text-[var(--navy-700)]">
                    <Icon icon={ICONS.shieldCheck} width={20} height={20} aria-hidden="true" />
                  </span>
                  <h2 className="mt-3.5 text-[17px] font-bold text-[var(--navy-900)]">Cyber</h2>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-600)]">
                    Assess cyber threats and review your defences.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSaving || !entitlements.cyberPreview}
                  onClick={() => void finishTour('/cyber', 'cyber')}
                  className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--blue-600)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Interested
                  <Icon icon={ICONS.arrowRight} width={14} height={14} aria-hidden="true" />
                </button>
              </div>

              {/* Airspace Card (Locked) */}
              <div className="flex flex-col justify-between rounded-[18px] border border-[var(--blue-200)] bg-[var(--white)] p-5 opacity-75">
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--ink-500)]">
                    <Icon icon={ICONS.lock} width={20} height={20} aria-hidden="true" />
                  </span>
                  <h2 className="mt-3.5 text-[17px] font-bold text-[var(--ink-600)]">Airspace</h2>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-500)]">
                    Drone and aviation intelligence is coming later.
                  </p>
                </div>
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="mt-5 inline-flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--ink-500)]"
                >
                  <Icon icon={ICONS.lock} width={13} height={13} aria-hidden="true" />
                  Locked
                </button>
              </div>
            </div>

            <div className="mt-6 text-center">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void finishTour('/workspace', 'general')}
                className="cursor-pointer text-[13px] font-semibold text-[var(--blue-600)] hover:text-[var(--navy-700)] hover:underline"
              >
                Skip and open General chat
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
