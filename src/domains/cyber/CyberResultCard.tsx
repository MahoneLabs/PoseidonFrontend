import { Icon } from '@iconify/react'
import { ICONS } from '../../lib/icons'
import type { CyberCheckResultData } from '../../services/types'

interface CyberResultCardProps {
  result: CyberCheckResultData
  onReset: () => void
}

const SEVERITY_STYLE: Record<string, string> = {
  critical: 'bg-[var(--danger)]/15 text-[var(--danger)] border-[var(--danger)]/30',
  high: 'bg-[var(--danger)]/12 text-[var(--danger)] border-[var(--danger)]/25',
  medium: 'bg-[var(--warning-bg)] text-[var(--warning-fg)] border-[var(--warning-fg)]/30',
  low: 'bg-[var(--blue-100)] text-[var(--navy-700)] border-[var(--blue-200)]',
  info: 'bg-[var(--blue-50)] text-[var(--ink-600)] border-[var(--blue-200)]',
  unknown: 'bg-[var(--blue-50)] text-[var(--ink-600)] border-[var(--blue-200)]',
}

/**
 * Evidence-first Cyber assessment result card (FR-026).
 * Explicitly surfaces limitations, source, UTC timestamp, and never marks failed/unavailable checks as "safe".
 */
export function CyberResultCard({ result, onReset }: CyberResultCardProps) {
  const isUnavailableOrFailed = result.status === 'unavailable' || result.status === 'failed'

  return (
    <div className="space-y-4 rounded-[20px] border border-[var(--blue-200)] bg-[var(--white)] p-5 shadow-[var(--shadow-card)] sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--blue-200)] pb-3.5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--blue-600)]">
            Assessment Result · {result.status}
          </p>
          <h2 className="mt-1 text-[18px] font-extrabold text-[var(--navy-900)]">
            Target: {result.targetSummary}
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-500)]">
            Source: {result.source} &middot; {result.timestampUtc}
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
        >
          Run another check
        </button>
      </div>

      {/* Explicit warning when check failed or was unavailable — never display "safe" */}
      {isUnavailableOrFailed && (
        <div
          role="alert"
          className="rounded-[12px] border border-[var(--danger)]/30 bg-[var(--danger)]/8 p-3.5 text-[13px] text-[var(--ink-900)]"
        >
          <p className="font-bold text-[var(--danger)]">
            Check did not complete ({result.status})
          </p>
          <p className="mt-0.5 text-[var(--ink-600)]">
            An incomplete or unavailable check does not mean the target is safe. Review the
            limitations below and retry when ready.
          </p>
        </div>
      )}

      {/* Risk Indicator (never framed as proof) */}
      {result.riskIndicator && (
        <div className="rounded-[14px] border border-[var(--warning-fg)]/30 bg-[var(--warning-bg)]/60 p-3.5">
          <p className="text-[12px] font-bold text-[var(--ink-900)]">
            Risk indicator: {result.riskIndicator.label}
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--ink-600)]">
            {result.riskIndicator.explanation}
          </p>
        </div>
      )}

      {/* Checks Actually Performed */}
      {result.checksPerformed.length > 0 && (
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-500)]">
            Checks performed ({result.checksPerformed.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {result.checksPerformed.map((check) => (
              <span
                key={check}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--navy-700)]"
              >
                <Icon icon={ICONS.check} width={12} height={12} aria-hidden="true" />
                {check}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Findings & Evidence */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-500)]">
          Findings &amp; Evidence
        </p>
        {result.findings.length === 0 ? (
          <p className="mt-2 rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 p-3 text-[13px] text-[var(--ink-600)]">
            No specific findings were returned for the checks performed. Note that &ldquo;no
            finding&rdquo; is not a guarantee of complete security.
          </p>
        ) : (
          <ul className="mt-2 space-y-2.5">
            {result.findings.map((finding) => (
              <li
                key={finding.id}
                className="rounded-[14px] border border-[var(--blue-200)] bg-[var(--blue-50)]/40 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px] font-bold text-[var(--navy-900)]">
                    {finding.title}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--ink-600)]">
                      {finding.status}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold uppercase ${
                        SEVERITY_STYLE[finding.severity] ?? SEVERITY_STYLE.info
                      }`}
                    >
                      {finding.severity}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ink-600)]">
                  {finding.evidence}
                </p>
                {finding.confidence && (
                  <p className="mt-1 font-mono text-[11px] text-[var(--ink-500)]">
                    Confidence: {finding.confidence}
                  </p>
                )}
                {finding.remediation && (
                  <p className="mt-2 rounded-lg bg-[var(--white)] px-3 py-2 text-[12.5px] text-[var(--navy-900)]">
                    <strong>Remediation:</strong> {finding.remediation}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Extracted Identifiers (Scam / Fraud) */}
      {result.extractedIdentifiers &&
        ((result.extractedIdentifiers.urls?.length ?? 0) > 0 ||
          (result.extractedIdentifiers.emails?.length ?? 0) > 0 ||
          (result.extractedIdentifiers.phones?.length ?? 0) > 0) && (
          <div className="rounded-[14px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 p-3.5 text-[12.5px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-500)]">
              Extracted Identifiers
            </p>
            <div className="mt-2 space-y-1 font-mono text-[12px] text-[var(--ink-900)]">
              {result.extractedIdentifiers.urls?.length ? (
                <p>URLs: {result.extractedIdentifiers.urls.join(', ')}</p>
              ) : null}
              {result.extractedIdentifiers.emails?.length ? (
                <p>Emails: {result.extractedIdentifiers.emails.join(', ')}</p>
              ) : null}
              {result.extractedIdentifiers.phones?.length ? (
                <p>Phones: {result.extractedIdentifiers.phones.join(', ')}</p>
              ) : null}
            </div>
          </div>
        )}

      {/* Investigation Timeline */}
      {result.timeline && result.timeline.length > 0 && (
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-500)]">
            Investigation Timeline (UTC)
          </p>
          <ol className="mt-2 space-y-1.5 border-l-2 border-[var(--blue-200)] pl-3.5 text-[12.5px]">
            {result.timeline.map((item, idx) => (
              <li key={`${item.timestampUtc}-${idx}`}>
                <span className="font-mono text-[11px] text-[var(--ink-500)]">
                  {item.timestampUtc}
                </span>{' '}
                <span className="text-[var(--ink-900)]">{item.event}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Limitations & Next Steps */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-[12px] border border-[var(--warning-fg)]/25 bg-[var(--warning-bg)]/50 p-3.5 text-[12.5px]">
          <p className="font-bold text-[var(--ink-900)]">Limitations &amp; Unknowns</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[var(--ink-600)]">
            {result.limitations.map((lim) => (
              <li key={lim}>{lim}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/70 p-3.5 text-[12.5px]">
          <p className="font-bold text-[var(--navy-900)]">Safe Next Steps</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[var(--ink-600)]">
            {result.nextSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
