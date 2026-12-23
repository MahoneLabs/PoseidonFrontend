import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { LogoMark } from '../../assets/Logo'
import { ICONS } from '../../lib/icons'
import { speak, stopSpeaking, useIsSpeaking } from '../../hooks/useTapToSpeak'
import type { GeneralChatTurn } from '../../state/useGeneralChatStore'
import type { RoutedDomain } from '../../services/types'
import { usePlatformStore } from '../../state/usePlatformStore'

interface GeneralAnswerCardProps {
  turn: GeneralChatTurn
  isLatest: boolean
  isPending: boolean
  onCancel: () => void
  onRetry: (question: string) => void
}

const DOMAIN_BADGE: Record<
  RoutedDomain,
  { label: string; icon: (typeof ICONS)[keyof typeof ICONS]; path?: string }
> = {
  general: { label: 'Ask Poseidon · General AI', icon: ICONS.search },
  marine: { label: 'Routed · Marine', icon: ICONS.ship, path: '/marine' },
  cyber: { label: 'Routed · Cyber', icon: ICONS.shieldCheck, path: '/cyber' },
  airspace: { label: 'Airspace · Locked', icon: ICONS.lock, path: '/airspace' },
}

export function GeneralAnswerCard({
  turn,
  isLatest,
  isPending,
  onCancel,
  onRetry,
}: GeneralAnswerCardProps) {
  const navigate = useNavigate()
  const isSpeaking = useIsSpeaking()
  const voiceGender = usePlatformStore((s) => s.plan) // keep store import minimal; voice gender read below
  void voiceGender

  const response = turn.response
  const domainMeta = response ? DOMAIN_BADGE[response.routedDomain] ?? DOMAIN_BADGE.general : null

  return (
    <div className="space-y-3">
      {/* User Question Bubble */}
      <div className="flex justify-end">
        <div className="max-w-[88%] rounded-[18px] rounded-tr-[4px] bg-[var(--navy-900)] px-4 py-2.5 text-[13.5px] font-medium text-[var(--white)] shadow-[var(--shadow-card)] sm:max-w-xl sm:text-[14px]">
          {turn.question}
        </div>
      </div>

      {/* Assistant Response */}
      <div className="flex items-start gap-2.5 sm:gap-3">
        <span className="mt-0.5 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--white)] sm:inline-flex">
          <LogoMark size={18} variant="blue" />
        </span>

        <div className="min-w-0 flex-1 space-y-2.5">
          {/* Loading / Progress State */}
          {isLatest && isPending && !response && !turn.error && !turn.cancelled && (
            <div className="rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[var(--blue-600)]" />
                  <p className="text-[13px] font-semibold text-[var(--navy-900)]">
                    Routing and checking authorised sources…
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-3 py-1 text-[11.5px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
                >
                  <Icon icon={ICONS.x} width={12} height={12} aria-hidden="true" />
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Cancelled State */}
          {turn.cancelled && !response && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--blue-200)] bg-[var(--white)] px-4 py-3 text-[13px] text-[var(--ink-600)]">
              <span>Request cancelled.</span>
              <button
                type="button"
                onClick={() => onRetry(turn.question)}
                className="cursor-pointer rounded-full bg-[var(--blue-600)] px-3.5 py-1 text-[12px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)]"
              >
                Retry
              </button>
            </div>
          )}

          {/* Error State with Retry */}
          {turn.error && !response && (
            <div
              role="alert"
              className="rounded-[16px] border border-[var(--danger)]/30 bg-[var(--white)] p-4 shadow-[var(--shadow-card)]"
            >
              <p className="text-[13px] font-bold text-[var(--danger)]">
                Could not complete request
              </p>
              <p className="mt-1 text-[13px] text-[var(--ink-600)]">{turn.error}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRetry(turn.question)}
                  className="cursor-pointer rounded-full bg-[var(--blue-600)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)]"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/marine')}
                  className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
                >
                  Open Marine
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/cyber')}
                  className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
                >
                  Open Cyber
                </button>
              </div>
            </div>
          )}

          {/* Structured Routed Answer */}
          {response && domainMeta && (
            <div className="rounded-[18px] border border-[var(--blue-200)] bg-[var(--white)] p-4 shadow-[var(--shadow-card)] sm:p-5">
              {/* Header: Routing badge + Access state + Read Aloud */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--blue-200)] pb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
                      response.routedDomain === 'airspace' || response.accessStatus === 'locked'
                        ? 'bg-[var(--blue-50)] text-[var(--ink-500)] border border-[var(--blue-200)]'
                        : 'bg-[var(--blue-100)] text-[var(--navy-700)] border border-[var(--blue-200)]'
                    }`}
                  >
                    <Icon icon={domainMeta.icon} width={12} height={12} aria-hidden="true" />
                    {domainMeta.label}
                  </span>

                  {response.accessStatus === 'restricted' && (
                    <span className="rounded-full bg-[var(--warning-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--warning-fg)]">
                      Access restricted
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (isSpeaking) {
                        stopSpeaking()
                      } else {
                        speak(response.summary)
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
                  >
                    <Icon
                      icon={isSpeaking ? ICONS.square : ICONS.volume2}
                      width={12}
                      height={12}
                      aria-hidden="true"
                    />
                    {isSpeaking ? 'Stop' : 'Read aloud'}
                  </button>

                  {domainMeta.path && response.accessStatus !== 'locked' && (
                    <button
                      type="button"
                      onClick={() => navigate(domainMeta.path!)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--blue-600)] px-3 py-1 text-[11.5px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)]"
                    >
                      Open workspace
                      <Icon icon={ICONS.arrowRight} width={12} height={12} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {response.routingReason && (
                <p className="mt-2.5 text-[11.5px] font-medium text-[var(--ink-500)]">
                  Routing: {response.routingReason}
                </p>
              )}

              {/* Investigation Progress Events (if emitted by backend) */}
              {response.progress && response.progress.length > 0 && (
                <ul className="mt-3 space-y-1 rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/60 p-3 text-[12px]">
                  {response.progress.map((step) => (
                    <li key={step.step} className="flex items-center gap-2 text-[var(--ink-600)]">
                      <Icon
                        icon={step.status === 'done' ? ICONS.check : ICONS.info}
                        width={13}
                        height={13}
                        className="shrink-0 text-[var(--blue-600)]"
                        aria-hidden="true"
                      />
                      <span>{step.label}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Summary Body */}
              <p className="mt-3 whitespace-pre-line text-[13.5px] leading-relaxed text-[var(--ink-900)] sm:text-[14px]">
                {response.summary}
              </p>

              {/* Citations */}
              {response.citations && response.citations.length > 0 && (
                <div className="mt-4 border-t border-[var(--blue-200)] pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-500)]">
                    Sources &amp; Citations
                  </p>
                  <ul className="mt-2 space-y-1.5 text-[12px] text-[var(--ink-600)]">
                    {response.citations.map((cite) => (
                      <li key={cite.id} className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          <strong className="text-[var(--navy-900)]">{cite.label}</strong> &middot;{' '}
                          {cite.source}
                        </span>
                        {cite.timestampUtc && (
                          <span className="font-mono text-[11px] text-[var(--ink-500)]">
                            {cite.timestampUtc}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Limitations */}
              {response.limitations && response.limitations.length > 0 && (
                <div className="mt-3 rounded-[10px] border border-[var(--warning-fg)]/25 bg-[var(--warning-bg)]/60 px-3 py-2 text-[12px] text-[var(--ink-900)]">
                  <strong className="font-semibold">Limitations:</strong>{' '}
                  {response.limitations.join(' ')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
