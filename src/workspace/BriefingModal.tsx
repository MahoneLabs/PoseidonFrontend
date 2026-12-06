import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Icon } from '@iconify/react'
import { LogoLockup } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { cleanApiLabel, filterDisplayLimitations, formatUtcTimestamp } from '../lib/format'
import { speak, stopSpeaking, useIsSpeaking } from '../hooks/useTapToSpeak'
import { buildBriefingSpeech } from '../lib/voiceNarrator'
import { useWorkspaceStore } from '../state/useWorkspaceStore'

function CitationList({
  rowIds,
  onSelect,
}: {
  rowIds: string[]
  onSelect: (rowId: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  if (rowIds.length === 0) return null

  const maxCollapsed = 3
  const shown = expanded ? rowIds : rowIds.slice(0, maxCollapsed)
  const remaining = rowIds.length - shown.length

  return (
    <span className="ml-1 inline-flex flex-wrap items-center gap-1 align-baseline">
      {shown.map((rowId) => (
        <button
          key={rowId}
          type="button"
          onClick={() => onSelect(rowId)}
          title={`Inspect record ${rowId}`}
          aria-label={`Inspect underlying record ${rowId}`}
          className="inline-flex cursor-pointer items-center rounded-full border border-[var(--blue-200)] bg-[var(--blue-100)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--navy-700)] transition-colors hover:border-[var(--blue-600)] hover:bg-[var(--blue-600)] hover:text-[var(--white)]"
        >
          [{rowId.slice(0, 6)}]
        </button>
      ))}
      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex cursor-pointer items-center rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-600)] hover:bg-[var(--blue-100)] hover:text-[var(--navy-900)]"
        >
          +{remaining} more
        </button>
      )}
      {expanded && rowIds.length > maxCollapsed && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="inline-flex cursor-pointer items-center rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-600)] hover:bg-[var(--blue-100)]"
        >
          Show less
        </button>
      )}
    </span>
  )
}

export function BriefingModal() {
  const briefing = useWorkspaceStore((s) => s.activeBriefing)
  const open = useWorkspaceStore((s) => s.briefingModalOpen)
  const setOpen = useWorkspaceStore((s) => s.setBriefingModalOpen)
  const setSelectedEventId = useWorkspaceStore((s) => s.setSelectedEventId)
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab)
  const dispatchMapCommand = useWorkspaceStore((s) => s.dispatchMapCommand)
  const isSpeaking = useIsSpeaking()

  const handleCitationClick = (rowId: string) => {
    setSelectedEventId(rowId)
    dispatchMapCommand({ type: 'focus_event', eventId: rowId })
    setActiveTab('map')
    setOpen(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay
          data-lenis-prevent
          className="fixed inset-0 z-50 bg-[var(--navy-900)]/75 backdrop-blur-sm"
        />
        <Dialog.Content
          data-lenis-prevent
          className="fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[calc(100vw-24px)] max-w-[800px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-float)] focus:outline-none"
        >
          {briefing && (
            <>
              {/* Navy A4 Header Band */}
              <div className="relative bg-[var(--navy-900)] p-4 text-[var(--white)] sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <LogoLockup variant="dark" size={24} />
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isSpeaking) {
                          stopSpeaking()
                        } else {
                          speak(buildBriefingSpeech(briefing))
                        }
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors sm:px-3.5 sm:py-2 sm:text-[13px] ${
                        isSpeaking
                          ? 'border-[var(--danger)] bg-[var(--danger)] text-[var(--white)]'
                          : 'border-[var(--white)]/25 bg-[var(--white)]/10 text-[var(--white)] hover:bg-[var(--white)]/20'
                      }`}
                    >
                      <Icon
                        icon={isSpeaking ? ICONS.square : ICONS.volume2}
                        width={isSpeaking ? 11 : 14}
                        height={isSpeaking ? 11 : 14}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">
                        {isSpeaking ? 'Stop reading' : 'Read aloud'}
                      </span>
                      <span className="sm:hidden">{isSpeaking ? 'Stop' : 'Read'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--blue-600)] px-3 py-1.5 text-[12px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)] sm:px-4 sm:py-2 sm:text-[13px]"
                    >
                      <Icon icon={ICONS.download} width={14} height={14} aria-hidden="true" />
                      <span className="hidden sm:inline">Print / Save PDF</span>
                      <span className="sm:hidden">PDF</span>
                    </button>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close briefing"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--white)]/20 text-[var(--white)] hover:bg-[var(--navy-700)] sm:h-9 sm:w-9"
                      >
                        <Icon icon={ICONS.x} width={18} height={18} aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>
                </div>

                <Dialog.Title className="mt-3.5 text-[17px] font-extrabold leading-snug text-[var(--white)] sm:mt-4 sm:text-[22px]">
                  {cleanApiLabel(briefing.title)}
                </Dialog.Title>
                <Dialog.Description className="mt-1 font-mono text-[11px] text-[var(--blue-300)] sm:text-[12px]">
                  Generated {formatUtcTimestamp(briefing.generatedAt)}
                </Dialog.Description>
              </div>

              {/* Briefing Body */}
              <div className="space-y-5 p-4 sm:space-y-6 sm:p-6">
                {briefing.sections.map((section) => (
                  <div key={section.heading} className="space-y-2.5">
                    <h3 className="text-[13px] font-extrabold uppercase tracking-[0.12em] text-[var(--navy-700)]">
                      {section.heading}
                    </h3>
                    <div className="space-y-2.5 text-[14px] leading-relaxed text-[var(--ink-900)]">
                      {section.sentences
                        .filter((s) => !(s.kind === 'fact' && s.rowIds.length === 0))
                        .map((sentence, idx) => (
                          <p
                            key={`${section.heading}-${idx}`}
                            className="rounded-[10px] border border-[var(--blue-200)]/70 bg-[var(--blue-50)]/45 px-3.5 py-2.5"
                          >
                            <span>{sentence.text}</span>
                            <CitationList
                              rowIds={sentence.rowIds}
                              onSelect={handleCitationClick}
                            />
                          </p>
                        ))}
                    </div>
                  </div>
                ))}

                {/* Sources & Limitations Footer */}
                <div className="space-y-3 border-t border-[var(--blue-200)] pt-5 text-[12px] text-[var(--ink-600)]">
                  {briefing.sources.length > 0 && (
                    <div>
                      <p className="font-bold text-[var(--navy-900)]">Sources &amp; licences</p>
                      <ul className="mt-1 space-y-1">
                        {briefing.sources.map((src) => (
                          <li key={src.id}>
                            <strong className="text-[var(--ink-900)]">{src.label}</strong> (
                            {src.licence}) &middot; {src.credit}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {filterDisplayLimitations(briefing.limitations).length > 0 && (
                    <div className="rounded-[10px] border border-[var(--warning-fg)]/25 bg-[var(--warning-bg)] p-3 text-[var(--ink-900)]">
                      <p className="font-bold">Important notes</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[var(--ink-600)]">
                        {filterDisplayLimitations(briefing.limitations).map((lim, i) => (
                          <li key={i}>{cleanApiLabel(lim)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
