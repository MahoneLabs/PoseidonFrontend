import * as Tabs from '@radix-ui/react-tabs'
import * as Accordion from '@radix-ui/react-accordion'
import { Icon } from '@iconify/react'
import { LogoMark } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import type { AskAnswerData } from '../services/types'
import { UseCreateBriefingMutation } from '../services/mutations/ai'
import { useWorkspaceStore, type AnswerViewTab } from '../state/useWorkspaceStore'
import { WorkspaceMap } from './WorkspaceMap'
import { WorkspaceEventsTable } from './WorkspaceEventsTable'

interface AnswerCardProps {
  answer: AskAnswerData
  onFollowUp: (question: string) => void
}

export function AnswerCard({ answer, onFollowUp }: AnswerCardProps) {
  const activeTab = useWorkspaceStore((s) => s.activeTab)
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab)
  const openBriefing = useWorkspaceStore((s) => s.openBriefing)

  const { createBriefingMutationAsync, createBriefingIsPending } = UseCreateBriefingMutation()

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
      {/* Assistant Header + Summary */}
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--white)]">
          <LogoMark size={20} variant="blue" />
        </span>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[var(--blue-200)] bg-[var(--blue-100)] px-3 py-1 text-[12px] font-semibold text-[var(--navy-700)]">
                {answer.tool.label || answer.tool.name}
              </span>
              <span className="font-mono text-[12px] text-[var(--ink-500)] tabular-nums">
                {answer.rowCount} results &middot; {(answer.runMs / 1000).toFixed(1)}s
              </span>
            </div>

            <button
              type="button"
              onClick={handleGenerateBriefing}
              disabled={createBriefingIsPending}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--blue-600)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] disabled:opacity-60"
            >
              <Icon icon={ICONS.fileText} width={14} height={14} aria-hidden="true" />
              {createBriefingIsPending ? 'Generating briefing…' : 'Generate briefing'}
            </button>
          </div>

          {(answer.summary || answer.message) && (
            <p className="text-[15px] leading-relaxed text-[var(--ink-900)]">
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
          <Tabs.Root
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as AnswerViewTab)}
            className="rounded-[14px] border border-[var(--blue-200)] bg-[var(--white)] p-4 shadow-[var(--shadow-card)]"
          >
            <Tabs.List
              aria-label="Answer views"
              className="mb-4 flex flex-wrap gap-1.5 border-b border-[var(--blue-200)] pb-3"
            >
              {(
                [
                  { id: 'map', label: 'Map view', icon: ICONS.mapPin },
                  { id: 'table', label: `Results (${answer.events.length})`, icon: ICONS.ship },
                  { id: 'sources', label: 'Sources & rules', icon: ICONS.database },
                ] as const
              ).map((tab) => (
                <Tabs.Trigger
                  key={tab.id}
                  value={tab.id}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-transparent px-3.5 py-1.5 text-[13px] font-semibold text-[var(--ink-600)] transition-colors hover:bg-[var(--blue-50)] data-[state=active]:border-[var(--blue-200)] data-[state=active]:bg-[var(--blue-100)] data-[state=active]:text-[var(--navy-900)]"
                >
                  <Icon icon={tab.icon} width={14} height={14} aria-hidden="true" />
                  {tab.label}
                </Tabs.Trigger>
              ))}
            </Tabs.List>

            <Tabs.Content value="map">
              <WorkspaceMap events={answer.events} vessels={answer.vessels} />
            </Tabs.Content>

            <Tabs.Content value="table">
              <WorkspaceEventsTable
                answerId={answer.id}
                events={answer.events}
                vessels={answer.vessels}
                nextCursor={answer.nextCursor}
              />
            </Tabs.Content>

            <Tabs.Content value="sources">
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
                      <strong className="text-[var(--ink-900)]">{answer.sources.dataset}</strong> ({answer.sources.licence})
                    </p>
                    <p>{answer.sources.credit}</p>
                    <p className="font-mono text-[12px] text-[var(--ink-500)]">
                      Period: {answer.sources.period.start} to {answer.sources.period.end} (UTC)
                    </p>
                  </Accordion.Content>
                </Accordion.Item>

                <Accordion.Item value="rules" className="p-3.5">
                  <Accordion.Header>
                    <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between text-left text-[13px] font-bold text-[var(--navy-900)]">
                      <span>Published rules applied ({answer.sources.thresholds.length})</span>
                      <Icon icon={ICONS.chevronDown} width={16} height={16} aria-hidden="true" />
                    </Accordion.Trigger>
                  </Accordion.Header>
                  <Accordion.Content className="mt-2 space-y-2 text-[13px] text-[var(--ink-600)]">
                    {answer.sources.thresholds.map((t) => (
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
            </Tabs.Content>
          </Tabs.Root>

          {/* Honest blind-spot limitations */}
          {answer.limitations.length > 0 && (
            <p className="text-[12px] text-[var(--ink-500)]">
              {answer.limitations[0]}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
