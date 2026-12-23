import { useState } from 'react'
import { Icon } from '@iconify/react'
import { ICONS } from '../../lib/icons'
import { useRevokeAllSessionsMutation } from '../../services/mutations/auth'
import { usePlatformStore } from '../../state/usePlatformStore'

interface CyberRecoveryPanelProps {
  onBack: () => void
}

const RECOVERY_STEPS = [
  {
    title: '1. Recover via official account provider first',
    detail:
      'Use the official sign-in recovery page of your email, bank, or social platform—never click recovery links sent inside unexpected messages.',
  },
  {
    title: '2. Secure your primary email & enable MFA',
    detail:
      'Change your primary email password from a trusted device and enable app-based multi-factor authentication (avoid SMS-only where possible).',
  },
  {
    title: '3. Review active sessions and connected apps',
    detail:
      'Sign out unfamiliar devices and remove third-party app permissions you do not recognise.',
  },
  {
    title: '4. Preserve evidence before deleting',
    detail:
      'Keep screenshots, alert timestamps, and sender headers if you plan to report the incident to your organisation or bank.',
  },
]

/**
 * Dedicated Account Recovery flow ("I lost access", FR-027 / FR-030).
 * Separated from scam/message review and never performs automatic account changes.
 */
export function CyberRecoveryPanel({ onBack }: CyberRecoveryPanelProps) {
  const user = usePlatformStore((s) => s.user)
  const { revokeAllSessionsMutationAsync, revokeAllSessionsIsPending } =
    useRevokeAllSessionsMutation()
  const [accountType, setAccountType] = useState<'poseidon' | 'external'>('external')

  return (
    <div className="space-y-5 rounded-[20px] border border-[var(--blue-200)] bg-[var(--white)] p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--blue-200)] pb-3.5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--warning-fg)]">
            Account Recovery Guidance
          </p>
          <h2 className="mt-1 text-[18px] font-extrabold text-[var(--navy-900)]">
            Lost access to an account?
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--ink-600)]">
            Poseidon guides you through safe recovery steps and never alters external account
            settings automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
        >
          Back to Cyber checks
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setAccountType('external')}
          className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold ${
            accountType === 'external'
              ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-[var(--white)]'
              : 'border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)]'
          }`}
        >
          Email, social, or work account
        </button>
        <button
          type="button"
          onClick={() => setAccountType('poseidon')}
          className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold ${
            accountType === 'poseidon'
              ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-[var(--white)]'
              : 'border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)]'
          }`}
        >
          My Poseidon session
        </button>
      </div>

      {accountType === 'poseidon' && (
        <div className="rounded-[14px] border border-[var(--blue-200)] bg-[var(--blue-50)]/70 p-4 text-[13px]">
          <p className="font-bold text-[var(--navy-900)]">Poseidon Session Control</p>
          <p className="mt-1 text-[var(--ink-600)]">
            If you suspect someone else has an active Poseidon session, you can explicitly revoke
            your active Poseidon sessions below.
          </p>
          <button
            type="button"
            disabled={!user || revokeAllSessionsIsPending}
            onClick={() => void revokeAllSessionsMutationAsync()}
            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--danger)] px-4 py-2 text-[12.5px] font-semibold text-[var(--white)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon icon={ICONS.lock} width={13} height={13} aria-hidden="true" />
            {revokeAllSessionsIsPending ? 'Revoking…' : 'Revoke all Poseidon sessions'}
          </button>
          {!user && (
            <p className="mt-1.5 text-[11.5px] text-[var(--ink-500)]">
              Sign in first to manage active Poseidon sessions.
            </p>
          )}
        </div>
      )}

      <ol className="space-y-2.5">
        {RECOVERY_STEPS.map((step) => (
          <li
            key={step.title}
            className="rounded-[14px] border border-[var(--blue-200)] bg-[var(--blue-50)]/40 p-3.5"
          >
            <p className="text-[13.5px] font-bold text-[var(--navy-900)]">{step.title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-600)]">{step.detail}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
