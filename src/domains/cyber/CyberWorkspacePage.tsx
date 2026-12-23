import { useId, useRef, useState } from 'react'
import { Icon } from '@iconify/react'
import { ICONS } from '../../lib/icons'
import { useRunCyberCheckMutation } from '../../services/mutations/cyber'
import { useCyberPreviewQuery, useCyberSkillsQuery } from '../../services/queries/cyber'
import type { CyberCheckResultData } from '../../services/types'
import { getApiErrorMessage } from '../../services/utils'
import { CyberRecoveryPanel } from './CyberRecoveryPanel'
import { CyberResultCard } from './CyberResultCard'
import {
  CYBER_WORKFLOWS,
  maskEmailForSummary,
  normalizeUrlInput,
  urlSchema,
  type CyberWorkflowConfig,
} from './cyberWorkflows'

interface ConfirmedSubmission {
  skillName: string
  summaryItems: { label: string; value: string }[]
  payload: Record<string, unknown> | FormData
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

/**
 * Poseidon Cyber Workspace (Phase 4).
 * Supports the four approved bounded workflows plus separate account recovery,
 * evidence confirmation before execution, cancellation, and evidence-first results.
 */
export function CyberWorkspacePage() {
  const targetId = useId()
  const notesId = useId()
  const authCheckId = useId()
  const fileInputId = useId()

  const { cyberPreviewData } = useCyberPreviewQuery(true)
  const { cyberSkillsData } = useCyberSkillsQuery(true)
  const { runCyberCheckMutationAsync, runCyberCheckIsPending } = useRunCyberCheckMutation()

  const [selectedWorkflow, setSelectedWorkflow] = useState<CyberWorkflowConfig | null>(null)
  const [showRecovery, setShowRecovery] = useState(false)

  const [targetInput, setTargetInput] = useState('')
  const [evidenceText, setEvidenceText] = useState('')
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null)
  const [authorised, setAuthorised] = useState(false)
  const [fieldError, setFieldError] = useState<string | null>(null)

  const [pendingConfirm, setPendingConfirm] = useState<ConfirmedSubmission | null>(null)
  const [result, setResult] = useState<CyberCheckResultData | null>(null)
  const [runError, setRunError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const previewDisabled = cyberPreviewData?.data?.enabled === false
  const registrySkills = cyberSkillsData?.data ?? cyberPreviewData?.data?.workflows ?? []

  const resetFormState = () => {
    setTargetInput('')
    setEvidenceText('')
    setScreenshotFile(null)
    setAuthorised(false)
    setFieldError(null)
    setPendingConfirm(null)
    setResult(null)
    setRunError(null)
  }

  const openWorkflow = (wf: CyberWorkflowConfig) => {
    resetFormState()
    setShowRecovery(false)
    setSelectedWorkflow(wf)
  }

  const resolveSkillName = (wf: CyberWorkflowConfig): string => {
    const matched = registrySkills.find(
      (s) => s.workflowId === wf.id || s.name === wf.defaultSkillName,
    )
    return matched?.name ?? wf.defaultSkillName
  }

  const handlePrepareConfirmation = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selectedWorkflow) return
    setFieldError(null)
    setRunError(null)

    const summaryItems: { label: string; value: string }[] = []
    let payload: Record<string, unknown> | FormData

    if (
      selectedWorkflow.id === 'website-vulnerability' ||
      selectedWorkflow.id === 'website-compromise'
    ) {
      const parsedUrl = urlSchema.safeParse(targetInput)
      if (!parsedUrl.success) {
        setFieldError(parsedUrl.error.issues[0]?.message ?? 'Enter a valid website URL.')
        return
      }
      if (!authorised) {
        setFieldError('Confirm authorisation before running this check.')
        return
      }
      const normalizedUrl = normalizeUrlInput(parsedUrl.data)
      summaryItems.push({ label: 'Website URL', value: normalizedUrl })
      summaryItems.push({ label: 'Authorisation', value: 'Confirmed by user' })

      if (selectedWorkflow.id === 'website-compromise' && evidenceText.trim()) {
        summaryItems.push({
          label: 'Authorised log/evidence',
          value: `${evidenceText.trim().length} characters attached`,
        })
      }

      payload = {
        url: normalizedUrl,
        authorised: true,
        ...(selectedWorkflow.id === 'website-compromise' && evidenceText.trim()
          ? { evidence: evidenceText.trim() }
          : {}),
      }
    } else if (selectedWorkflow.id === 'breach-exposure') {
      const trimmed = targetInput.trim()
      if (!trimmed || (!trimmed.includes('@') && !trimmed.includes('.'))) {
        setFieldError('Enter a valid email address or domain name.')
        return
      }
      const isEmail = trimmed.includes('@')
      summaryItems.push({
        label: isEmail ? 'Email address' : 'Domain',
        value: isEmail ? maskEmailForSummary(trimmed) : trimmed.toLowerCase(),
      })
      payload = isEmail ? { email: trimmed } : { domain: trimmed.toLowerCase() }
    } else {
      // Scam & Fraud Detection
      const trimmedText = evidenceText.trim()
      const trimmedTarget = targetInput.trim()
      if (!trimmedText && !trimmedTarget && !screenshotFile) {
        setFieldError('Provide a suspicious message, URL/phone/email, or screenshot.')
        return
      }

      if (screenshotFile) {
        const fd = new FormData()
        fd.append('file', screenshotFile)
        if (trimmedTarget) fd.append('indicator', trimmedTarget)
        if (trimmedText) fd.append('message', trimmedText)
        payload = fd
        summaryItems.push({
          label: 'Screenshot',
          value: `${screenshotFile.name} (${Math.round(screenshotFile.size / 1024)} KB)`,
        })
      } else {
        payload = {
          ...(trimmedTarget ? { indicator: trimmedTarget } : {}),
          ...(trimmedText ? { message: trimmedText } : {}),
        }
      }

      if (trimmedTarget) {
        summaryItems.push({ label: 'URL / Phone / Email', value: trimmedTarget })
      }
      if (trimmedText) {
        summaryItems.push({
          label: 'Message text',
          value: `${trimmedText.slice(0, 80)}${trimmedText.length > 80 ? '…' : ''}`,
        })
      }
    }

    setPendingConfirm({
      skillName: resolveSkillName(selectedWorkflow),
      summaryItems,
      payload,
    })
  }

  const handleConfirmedRun = async () => {
    if (!pendingConfirm) return
    setRunError(null)
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await runCyberCheckMutationAsync({
        skillName: pendingConfirm.skillName,
        confirmedPayload: pendingConfirm.payload,
        signal: controller.signal,
      })
      if (res?.data) {
        setResult(res.data)
        setPendingConfirm(null)
      } else {
        setRunError('The Cyber skill endpoint returned an empty response. No safety claim was made.')
      }
    } catch (err) {
      if (controller.signal.aborted) return
      setRunError(
        getApiErrorMessage(
          err,
          'Cyber check endpoint (/skills/cyber) is not reachable yet. Nothing was marked safe.',
        ),
      )
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
    }
  }

  const handleCancelConfirmation = () => {
    abortRef.current?.abort()
    setPendingConfirm(null)
  }

  if (previewDisabled) {
    return (
      <div className="flex h-full items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-lg rounded-[20px] border border-[var(--blue-200)] bg-[var(--white)] p-6 text-center shadow-[var(--shadow-card)]">
          <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--blue-50)] text-[var(--navy-700)]">
            <Icon icon={ICONS.lock} width={20} height={20} aria-hidden="true" />
          </span>
          <h1 className="mt-3 text-[20px] font-extrabold text-[var(--navy-900)]">
            Cyber preview is not enabled for this account
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[var(--ink-600)]">
            {cyberPreviewData?.data?.message ||
              'Your account does not currently have an active Cyber preview entitlement.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header Card */}
        <div className="rounded-[20px] border border-[var(--blue-200)] bg-[var(--white)] p-5 shadow-[var(--shadow-card)] sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--blue-600)]">
                Poseidon Cyber · Preview Workspace
              </p>
              <h1 className="mt-1 text-[20px] font-extrabold tracking-[-0.02em] text-[var(--navy-900)] sm:text-[24px]">
                Digital threat, scam &amp; fraud intelligence.
              </h1>
              <p className="mt-1 text-[13.5px] text-[var(--ink-600)]">
                {registrySkills.length > 0
                  ? `${registrySkills.length} Cyber checks loaded from registry.`
                  : 'Select one of the four approved workflows below.'}{' '}
                Every assessment shows its evidence, limitations, and safe next steps.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                resetFormState()
                setSelectedWorkflow(null)
                setShowRecovery(true)
              }}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--warning-fg)]/35 bg-[var(--warning-bg)] px-4 py-2 text-[12.5px] font-bold text-[var(--ink-900)] transition-colors hover:opacity-90"
            >
              <Icon icon={ICONS.lock} width={14} height={14} aria-hidden="true" />
              I lost access (Recovery)
            </button>
          </div>
        </div>

        {/* View Switcher: Recovery Panel | Active Workflow | 4 Workflow Cards */}
        {showRecovery ? (
          <CyberRecoveryPanel onBack={() => setShowRecovery(false)} />
        ) : result ? (
          <CyberResultCard result={result} onReset={resetFormState} />
        ) : selectedWorkflow ? (
          <div className="space-y-4 rounded-[20px] border border-[var(--blue-200)] bg-[var(--white)] p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--blue-200)] pb-3.5">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)]">
                  <Icon icon={selectedWorkflow.icon} width={20} height={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-[17px] font-extrabold text-[var(--navy-900)]">
                    {selectedWorkflow.title}
                  </h2>
                  <p className="text-[12.5px] text-[var(--ink-600)]">{selectedWorkflow.summary}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  resetFormState()
                  setSelectedWorkflow(null)
                }}
                className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
              >
                All Cyber checks
              </button>
            </div>

            {runError && (
              <div
                role="alert"
                className="rounded-[12px] border border-[var(--danger)]/30 bg-[var(--danger)]/8 p-3.5 text-[13px] text-[var(--ink-900)]"
              >
                <p className="font-bold text-[var(--danger)]">Check unavailable or failed</p>
                <p className="mt-0.5 text-[var(--ink-600)]">{runError}</p>
              </div>
            )}

            {pendingConfirm ? (
              <div className="space-y-4 rounded-[16px] border border-[var(--blue-500)] bg-[var(--blue-50)]/60 p-4 sm:p-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--blue-600)]">
                    Confirm Evidence Before Submitting
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--ink-600)]">
                    Only the fields shown below will be sent to{' '}
                    <span className="font-mono text-[12px] text-[var(--navy-900)]">
                      {pendingConfirm.skillName}
                    </span>
                    . Cancel sends no evidence.
                  </p>
                </div>

                <dl className="space-y-2 rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] p-3.5 text-[13px]">
                  {pendingConfirm.summaryItems.map((item) => (
                    <div key={item.label} className="flex flex-wrap justify-between gap-2">
                      <dt className="font-semibold text-[var(--ink-500)]">{item.label}</dt>
                      <dd className="font-mono text-[12.5px] text-[var(--navy-900)]">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={handleCancelConfirmation}
                    className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-4 py-2 text-[13px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-50)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={runCyberCheckIsPending}
                    onClick={() => void handleConfirmedRun()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--blue-600)] px-5 py-2 text-[13px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {runCyberCheckIsPending ? 'Running check…' : 'Confirm & run check'}
                    <Icon icon={ICONS.arrowRight} width={14} height={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePrepareConfirmation} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor={targetId}
                    className="block text-[13px] font-bold text-[var(--navy-900)]"
                  >
                    {selectedWorkflow.id === 'breach-exposure'
                      ? 'Email address or verified domain'
                      : selectedWorkflow.id === 'scam-fraud'
                        ? 'Suspicious URL, phone number, or sender email (optional)'
                        : 'Website URL'}
                  </label>
                  <input
                    id={targetId}
                    type="text"
                    value={targetInput}
                    onChange={(e) => {
                      setTargetInput(e.target.value)
                      if (fieldError) setFieldError(null)
                    }}
                    placeholder={
                      selectedWorkflow.id === 'breach-exposure'
                        ? 'e.g. analyst@agency.gov.ng or example.com'
                        : selectedWorkflow.id === 'scam-fraud'
                          ? 'e.g. https://suspicious-link.example or +234...'
                          : 'https://example.com'
                    }
                    className="mt-1.5 w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-600)] focus:bg-[var(--white)] focus:outline-none"
                  />
                </div>

                {(selectedWorkflow.id === 'website-compromise' ||
                  selectedWorkflow.id === 'scam-fraud') && (
                  <div>
                    <label
                      htmlFor={notesId}
                      className="block text-[13px] font-bold text-[var(--navy-900)]"
                    >
                      {selectedWorkflow.id === 'website-compromise'
                        ? 'Owner-authorised log snippet or hosting notes (optional)'
                        : 'Copied message, SMS, email, or WhatsApp text'}
                    </label>
                    <textarea
                      id={notesId}
                      rows={4}
                      value={evidenceText}
                      onChange={(e) => {
                        setEvidenceText(e.target.value)
                        if (fieldError) setFieldError(null)
                      }}
                      placeholder={
                        selectedWorkflow.id === 'website-compromise'
                          ? 'Paste only logs or hosting indicators you are authorised to review…'
                          : 'Paste the suspicious message here…'
                      }
                      className="mt-1.5 w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 px-3.5 py-2.5 text-[13.5px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-600)] focus:bg-[var(--white)] focus:outline-none"
                    />
                  </div>
                )}

                {selectedWorkflow.id === 'scam-fraud' && (
                  <div>
                    <label
                      htmlFor={fileInputId}
                      className="block text-[13px] font-bold text-[var(--navy-900)]"
                    >
                      Screenshot or image for OCR review (optional, max 5 MB)
                    </label>
                    <input
                      id={fileInputId}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null
                        if (file && file.size > MAX_UPLOAD_BYTES) {
                          setFieldError('Screenshot must be 5 MB or smaller.')
                          e.target.value = ''
                          return
                        }
                        setScreenshotFile(file)
                        if (fieldError) setFieldError(null)
                      }}
                      className="mt-1.5 block w-full text-[13px] text-[var(--ink-600)] file:mr-3 file:cursor-pointer file:rounded-full file:border file:border-[var(--blue-200)] file:bg-[var(--blue-50)] file:px-3.5 file:py-1.5 file:text-[12px] file:font-semibold file:text-[var(--navy-700)]"
                    />
                  </div>
                )}

                {selectedWorkflow.requiresAuthorisation && (
                  <label
                    htmlFor={authCheckId}
                    className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/60 p-3 text-[13px] text-[var(--ink-900)]"
                  >
                    <input
                      id={authCheckId}
                      type="checkbox"
                      checked={authorised}
                      onChange={(e) => {
                        setAuthorised(e.target.checked)
                        if (fieldError) setFieldError(null)
                      }}
                      className="mt-0.5 h-4 w-4 rounded border-[var(--blue-200)] text-[var(--blue-600)]"
                    />
                    <span>{selectedWorkflow.authorisationLabel}</span>
                  </label>
                )}

                {fieldError && (
                  <p role="alert" className="text-[12.5px] font-semibold text-[var(--danger)]">
                    {fieldError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="max-w-xl text-[11.5px] text-[var(--ink-500)]">
                    {selectedWorkflow.limitationsNotice}
                  </p>
                  <button
                    type="submit"
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--blue-600)] px-5 py-2.5 text-[13.5px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)]"
                  >
                    Review &amp; confirm
                    <Icon icon={ICONS.arrowRight} width={14} height={14} aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {CYBER_WORKFLOWS.map((wf) => (
              <button
                key={wf.id}
                type="button"
                onClick={() => openWorkflow(wf)}
                className="flex cursor-pointer flex-col justify-between rounded-[18px] border border-[var(--blue-200)] bg-[var(--white)] p-5 text-left shadow-[var(--shadow-card)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--blue-500)] hover:shadow-[var(--shadow-float)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)]">
                      <Icon icon={wf.icon} width={19} height={19} aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-[var(--blue-100)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--navy-700)]">
                      Approved check
                    </span>
                  </div>
                  <h2 className="mt-3.5 text-[16px] font-bold text-[var(--navy-900)]">
                    {wf.title}
                  </h2>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-600)]">
                    {wf.summary}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--blue-200)] pt-3 text-[11.5px] text-[var(--ink-500)]">
                  <span className="truncate font-mono">{wf.inputsHint}</span>
                  <Icon
                    icon={ICONS.arrowRight}
                    width={14}
                    height={14}
                    className="shrink-0 text-[var(--blue-600)]"
                    aria-hidden="true"
                  />
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Limitations Footer */}
        <p className="rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] px-4 py-3 text-[12px] text-[var(--ink-600)]">
          <strong className="text-[var(--navy-900)]">Evidence notice:</strong> A risk score is an
          indicator, not proof of fraud or compromise. Poseidon Cyber performs only authorised,
          non-destructive checks and never changes your account settings automatically.
        </p>
      </div>
    </div>
  )
}
