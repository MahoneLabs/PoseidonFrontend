import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { ICONS } from '../../lib/icons'
import { AIRSPACE_FUTURE_CAPABILITIES } from './airspaceTypes'

/**
 * Locked Airspace domain view (FR-005 / FR-056 / Phase 7 foundation).
 * Direct URL access is blocked from operational tools and displays only the
 * non-operational future capability roadmap.
 */
export function AirspaceLockedPage() {
  const navigate = useNavigate()

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-8">
      <div className="mx-auto max-w-2xl rounded-[20px] border border-[var(--blue-200)] bg-[var(--white)] p-6 text-center shadow-[var(--shadow-card)] sm:p-8">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)]">
          <Icon icon={ICONS.lock} width={22} height={22} aria-hidden="true" />
        </span>

        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--blue-600)]">
          Poseidon Airspace · Locked
        </p>
        <h1 className="mt-1.5 text-[22px] font-extrabold tracking-[-0.02em] text-[var(--navy-900)] sm:text-[26px]">
          Drone &amp; aviation intelligence is coming later.
        </h1>
        <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--ink-600)]">
          Poseidon Airspace is not yet enabled. Aerial imagery analysis and drone-data
          capabilities remain locked until explicit entitlement and backend verification.
        </p>

        {/* Future-stage capability foundation (locked / read-only) */}
        <ul
          aria-label="Planned Airspace capabilities"
          className="mt-6 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-2"
        >
          {AIRSPACE_FUTURE_CAPABILITIES.map((cap) => (
            <li
              key={cap.id}
              className="rounded-[14px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 p-3.5 opacity-80"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-[var(--navy-900)]">{cap.title}</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-500)]">
                  <Icon icon={ICONS.lock} width={10} height={10} aria-hidden="true" />
                  Locked
                </span>
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--ink-600)]">
                {cap.description}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => navigate('/workspace')}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--blue-600)] px-5 py-2.5 text-[13.5px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)]"
          >
            Open Ask Poseidon
            <Icon icon={ICONS.arrowRight} width={15} height={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/marine')}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-5 py-2.5 text-[13.5px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-100)]"
          >
            Go to Marine
          </button>
        </div>
      </div>
    </div>
  )
}
