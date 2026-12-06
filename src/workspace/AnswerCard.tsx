import * as Tabs from '@radix-ui/react-tabs'
import * as Accordion from '@radix-ui/react-accordion'
import { Icon } from '@iconify/react'
import { LogoMark } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { cleanApiLabel, filterDisplayLimitations } from '../lib/format'
import { speak, stopSpeaking, useIsSpeaking } from '../hooks/useTapToSpeak'
import {
  buildFullExplanationSpeech,
  buildMapSpeech,
  buildResultsSpeech,
  buildSourcesSpeech,
} from '../lib/voiceNarrator'
import type { AskAnswerData } from '../services/types'
import { UseCreateBriefingMutation } from '../services/mutations/ai'
import { useWorkspaceStore, type AnswerViewTab } from '../state/useWorkspaceStore'
import { WorkspaceMap } from './WorkspaceMap'
import { WorkspaceEventsTable } from './WorkspaceEventsTable'

interface AnswerCardProps {
  answer: AskAnswerData
  onFollowUp: (question: string) => void
}

const OFFLINE_FALLBACK_SAMPLES = [
  'Which vessels switched off AIS inside our EEZ in the last 90 days?',
  'Which trawlers fished within 5 nautical miles of the coast in October?',
  'Which vessels met at sea off Escravos or Bonny last month?',
  'Which vessels were loitering far offshore in the last 30 days?',
]

export function AnswerCard({ answer, onFollowUp }: AnswerCardProps) {
  const activeTab = useWorkspaceStore((s) => s.activeTab)
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab)
  const selectedEventId = useWorkspaceStore((s) => s.selectedEventId)
  const openBriefing = useWorkspaceStore((s) => s.openBriefing)
  const isSpeaking = useIsSpeaking()

  const { createBriefingMutationAsync, createBriefingIsPending } = UseCreateBriefingMutation()

  const handleExplainAll = () => {
    if (isSpeaking) {
      stopSpeaking()
      return
    }
    speak(buildFullExplanationSpeech(answer, selectedEventId))
  }

  const handleExplainCurrentTab = () => {
    if (isSpeaking) {
      stopSpeaking()
      return
    }
    if (activeTab === 'map') {
      speak(buildMapSpeech(answer, selectedEventId))
    } else if (activeTab === 'table') {
      speak(buildResultsSpeech(answer))
    } else {
      speak(buildSourcesSpeech(answer))
    }
  }

  const events = answer.events ?? []
  const vessels = answer.vessels ?? []
  const limitations = filterDisplayLimitations(answer.limitations)
  const isError = answer.status === 'error'
  const rawToolName = (answer.tool?.name || '').toLowerCase()
  const rawToolLabel = cleanApiLabel(answer.tool?.label || answer.tool?.name)
  const isCannotAnswer =
    rawToolName === 'cannot_answer' || rawToolLabel.toLowerCase() === 'cannot answer'
  const toolLabel = isCannotAnswer ? '' : rawToolLabel
  const resultCount = answer.rowCount ?? events.length

  const handleGenerateBriefing = async () => {
    try {
      const res = await createBriefingMutationAsync({ answerId: answer.id })
      if (res?.data) {
        openBriefing(res.data)
      }
    } catch {
      // Toast already handled by UseCreateBriefingMutation
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 sm:gap-3">
        <span className="mt-0.5 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--white)] sm:inline-flex">
          <LogoMark size={20} variant="blue" />
        </span>

        <div className="min-w-0 flex-1 space-y-3">
          {/* Error state returned by backend (status: "error") */}
          {isError ? (
            <div className="rounded-[14px] border border-[var(--warning-fg)]/35 bg-[var(--white)] p-3.5 shadow-[var(--shadow-card)] sm:p-4">
              <div className="flex items-start gap-2.5">
                <Icon
                  icon={ICONS.info}
                  width={18}
                  height={18}
                  className="mt-0.5 shrink-0 text-[var(--warning-fg)]"
                  aria-hidden="true"
                />
                <div className="flex-1">
                  <p className="text-[14px] font-bold text-[var(--navy-900)]">
                    {answer.message || 'The question service is temporarily unavailable.'}
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--ink-600)]">
                    Try retrying your question or pick one of the prepared sample questions below:
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onFollowUp(answer.question)}
                      className="cursor-pointer rounded-full bg-[var(--blue-600)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)]"
                    >
                      Retry
                    </button>
                    {OFFLINE_FALLBACK_SAMPLES.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onFollowUp(q)}
                        className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-3 py-1.5 text-left text-[12px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Header Bar: Tool chip, result count, voice & briefing buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--white)] sm:hidden">
                    <LogoMark size={15} variant="blue" />
                  </span>
                  {toolLabel && (
                    <span className="max-w-full break-words rounded-full border border-[var(--blue-200)] bg-[var(--blue-100)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--navy-700)] sm:px-3 sm:py-1 sm:text-[12px]">
                      {toolLabel}
                    </span>
                  )}
                  {!isCannotAnswer && resultCount > 0 && (
                    <span className="font-mono text-[11px] text-[var(--ink-500)] tabular-nums sm:text-[12px]">
                      {resultCount} {resultCount === 1 ? 'result' : 'results'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(answer.speech || answer.summary || events.length > 0 || answer.sources) && (
                    <button
                      type="button"
                      onClick={handleExplainAll}
                      title={
                        isSpeaking
                          ? 'Stop voice explanation'
                          : 'Explain summary, map, results, and sources aloud'
                      }
                      aria-label={isSpeaking ? 'Stop speaking' : 'Explain everything aloud'}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                        isSpeaking
                          ? 'border-[var(--danger)] bg-[var(--danger)] text-[var(--white)]'
                          : 'border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)] hover:bg-[var(--blue-100)]'
                      }`}
                    >
                      <Icon
                        icon={isSpeaking ? ICONS.square : ICONS.volume2}
                        width={isSpeaking ? 11 : 14}
                        height={isSpeaking ? 11 : 14}
                        aria-hidden="true"
                      />
                      {isSpeaking ? 'Stop' : 'Explain all'}
                    </button>
                  )}

                  {events.length > 0 && (
                    <button
                      type="button"
                      onClick={handleGenerateBriefing}
                      disabled={createBriefingIsPending}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--blue-600)] px-3 py-1.5 text-[12px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] disabled:opacity-60 sm:px-3.5"
                    >
                      <Icon icon={ICONS.fileText} width={14} height={14} aria-hidden="true" />
                      {createBriefingIsPending ? 'Generating…' : 'Generate briefing'}
                    </button>
                  )}
                </div>
              </div>

              {(answer.summary || answer.message) && (
                <p className="break-words text-[14px] leading-relaxed text-[var(--ink-900)] sm:text-[15px]">
                  {answer.summary || answer.message}
                </p>
              )}

              {/* Clarification quick replies if backend asks a follow-up */}
              {answer.clarification && (
                <div className="rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] p-4">
                  <p className="text-[14px] font-bold text-[var(--navy-900)]">
                    {answer.clarification.question}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {answer.clarification.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onFollowUp(opt)}
                        className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Radix UI Tabs: Map | Results Table | Sources */}
              {(events.length > 0 || answer.sources) && (
                <Tabs.Root
                  value={activeTab}
                  onValueChange={(v) => setActiveTab(v as AnswerViewTab)}
                  className="rounded-[14px] border border-[var(--blue-200)] bg-[var(--white)] p-3 shadow-[var(--shadow-card)] sm:p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--blue-200)] pb-2.5 sm:mb-4 sm:pb-3">
                    <Tabs.List
                      aria-label="Answer views"
                      className="flex flex-nowrap gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible"
                    >
                      {(
                        [
                          { id: 'map', label: 'Map view', icon: ICONS.mapPin },
                          { id: 'table', label: `Results (${events.length})`, icon: ICONS.ship },
                          { id: 'sources', label: 'Sources & rules', icon: ICONS.database },
                        ] as const
                      ).map((tab) => (
                        <Tabs.Trigger
                          key={tab.id}
                          value={tab.id}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-transparent px-3 py-1.5 text-[12px] font-semibold text-[var(--ink-600)] transition-colors hover:bg-[var(--blue-50)] data-[state=active]:border-[var(--blue-200)] data-[state=active]:bg-[var(--blue-100)] data-[state=active]:text-[var(--navy-900)] sm:px-3.5 sm:text-[13px]"
                        >
                          <Icon icon={tab.icon} width={14} height={14} aria-hidden="true" />
                          {tab.label}
                        </Tabs.Trigger>
                      ))}
                    </Tabs.List>

                    <button
                      type="button"
                      onClick={handleExplainCurrentTab}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-3 py-1 text-[11.5px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-50)]"
                    >
                      <Icon
                        icon={isSpeaking ? ICONS.square : ICONS.volume2}
                        width={isSpeaking ? 10 : 13}
                        height={isSpeaking ? 10 : 13}
                        aria-hidden="true"
                      />
                      {isSpeaking
                        ? 'Stop'
                        : activeTab === 'map'
                          ? 'Explain map'
                          : activeTab === 'table'
                            ? 'Explain results'
                            : 'Explain sources'}
                    </button>
                  </div>

                  <Tabs.Content value="map">
                    <WorkspaceMap events={events} vessels={vessels} />
                  </Tabs.Content>

                  <Tabs.Content value="table">
                    <WorkspaceEventsTable
                      answerId={answer.id}
                      events={events}
                      vessels={vessels}
                      nextCursor={answer.nextCursor}
                    />
                  </Tabs.Content>

                  <Tabs.Content value="sources">
                    {answer.sources ? (
                      <Accordion.Root
                        type="multiple"
                        defaultValue={['dataset', 'rules']}
                        className="divide-y divide-[var(--blue-200)] rounded-[10px] border border-[var(--blue-200)]"
                      >
                        <Accordion.Item value="dataset" className="p-3.5">
                          <Accordion.Header>
                            <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between text-left text-[13px] font-bold text-[var(--navy-900)]">
                              <span>Dataset &amp; licence</span>
                              <Icon icon={ICONS.chevronDown} width={16} height={16} aria-hidden="true" />
                            </Accordion.Trigger>
                          </Accordion.Header>
                          <Accordion.Content className="mt-2 space-y-1 text-[13px] text-[var(--ink-600)]">
                            <p>
                              <strong className="text-[var(--ink-900)]">
                                {answer.sources.dataset}
                              </strong>{' '}
                              ({answer.sources.licence})
                            </p>
                            <p>{answer.sources.credit}</p>
                            {answer.sources.period && (
                              <p className="font-mono text-[12px] text-[var(--ink-500)]">
                                Period: {answer.sources.period.start} to {answer.sources.period.end} (UTC)
                              </p>
                            )}
                          </Accordion.Content>
                        </Accordion.Item>

                        <Accordion.Item value="rules" className="p-3.5">
                          <Accordion.Header>
                            <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between text-left text-[13px] font-bold text-[var(--navy-900)]">
                              <span>
                                Published rules applied ({answer.sources.thresholds?.length ?? 0})
                              </span>
                              <Icon icon={ICONS.chevronDown} width={16} height={16} aria-hidden="true" />
                            </Accordion.Trigger>
                          </Accordion.Header>
                          <Accordion.Content className="mt-2 space-y-2 text-[13px] text-[var(--ink-600)]">
                            {(answer.sources.thresholds ?? []).map((t) => (
                              <div key={t.ruleId} className="rounded-lg bg-[var(--blue-50)] p-2.5">
                                <p className="font-bold text-[var(--navy-900)]">
                                  {t.label}: {t.value}
                                </p>
                                <p className="text-[12px] text-[var(--ink-500)]">{t.citation}</p>
                              </div>
                            ))}
                          </Accordion.Content>
                        </Accordion.Item>
                      </Accordion.Root>
                    ) : (
                      <p className="text-[13px] text-[var(--ink-500)]">
                        No source metadata was returned for this response.
                      </p>
                    )}
                  </Tabs.Content>
                </Tabs.Root>
              )}

              {limitations.length > 0 && (
                <p className="text-[12px] text-[var(--ink-500)]">{limitations[0]}</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
