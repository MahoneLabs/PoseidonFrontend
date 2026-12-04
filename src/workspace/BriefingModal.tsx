import * as Dialog from '@radix-ui/react-dialog'
import { Icon } from '@iconify/react'
import { LogoLockup } from '../assets/Logo'
import { CitationChip } from '../components/CitationChip'
import { ICONS } from '../lib/icons'
import { formatUtcTimestamp } from '../lib/format'
import { useWorkspaceStore } from '../state/useWorkspaceStore'

export function BriefingModal() {
  const briefing = useWorkspaceStore((s) => s.activeBriefing)
  const open = useWorkspaceStore((s) => s.briefingModalOpen)
  const setOpen = useWorkspaceStore((s) => s.setBriefingModalOpen)
  const setSelectedEventId = useWorkspaceStore((s) => s.setSelectedEventId)
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab)

  const handleCitationClick = (rowId: string) => {
    setSelectedEventId(rowId)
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
          className="fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[calc(100vw-24px)] max-w-[780px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-float)] focus:outline-none"
        >
          {briefing && (
            <>
              {/* Navy A4 Header Band */}
              <div className="flex flex-wrap items-start justify-between gap-4 bg-[var(--navy-900)] p-6 text-[var(--white)]">
                <div>
                  <LogoLockup variant="dark" size={26} />
                  <Dialog.Title className="mt-4 text-[22px] font-extrabold leading-tight text-[var(--white)]">
                    {briefing.title}
                  </Dialog.Title>
                  <Dialog.Description className="mt-1 font-mono text-[12px] text-[var(--blue-300)]">
                    Generated {formatUtcTimestamp(briefing.generatedAt)}
                  </Dialog.Description>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--blue-600)] px-4 py-2 text-[13px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)]"
                  >
                    <Icon icon={ICONS.download} width={14} height={14} aria-hidden="true" />
                    Print / Save PDF
                  </button>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close briefing"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--white)]/20 text-[var(--white)] hover:bg-[var(--navy-700)]"
                    >
                      <Icon icon={ICONS.x} width={18} height={18} aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </div>
              </div>

              {/* Briefing Body */}
              <div className="space-y-6 p-6">
                {briefing.sections.map((section) => (
                  <div key={section.heading} className="space-y-2.5">
                    <h3 className="text-[14px] font-extrabold uppercase tracking-[0.1em] text-[var(--navy-700)]">
                      {section.heading}
                    </h3>
                    <div className="space-y-2 text-[14px] leading-relaxed text-[var(--ink-900)]">
                      {section.sentences
                        .filter((s) => !(s.kind === 'fact' && s.rowIds.length === 0))
                        .map((sentence, idx) => (
                          <p key={`${section.heading}-${idx}`}>
                            {sentence.text}
                            {sentence.rowIds.map((rowId) => (
                              <CitationChip
                                key={rowId}
                                rowId={rowId}
                                onSelect={handleCitationClick}
                              />
                            ))}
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
                            <strong className="text-[var(--ink-900)]">{src.label}</strong> ({src.licence}) &middot; {src.credit}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {briefing.limitations.length > 0 && (
                    <div className="rounded-[10px] border border-[var(--warning-fg)]/25 bg-[var(--warning-bg)] p-3 text-[var(--ink-900)]">
                      <p className="font-bold">Important notes</p>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[var(--ink-600)]">
                        {briefing.limitations.map((lim, i) => (
                          <li key={i}>{lim}</li>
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
