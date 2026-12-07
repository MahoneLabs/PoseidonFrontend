import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Icon } from '@iconify/react'
import { LogoLockup } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { cleanApiLabel, filterDisplayLimitations, formatUtcTimestamp } from '../lib/format'
import { speak } from '../hooks/useTapToSpeak'
import { buildBriefingSpeech } from '../lib/voiceNarrator'
import type { BriefingData } from '../services/types'
import { useWorkspaceStore } from '../state/useWorkspaceStore'

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/**
 * Prints a clean, full multi-page A4 PDF of the briefing via a hidden iframe
 * so Radix modal positioning/scrolling can never clip or shift the document.
 */
function printBriefingDocument(briefing: BriefingData): void {
  const title = escapeHtml(cleanApiLabel(briefing.title))
  const generatedAt = escapeHtml(formatUtcTimestamp(briefing.generatedAt))
  const displayLimitations = filterDisplayLimitations(briefing.limitations)

  const sectionsHtml = briefing.sections
    .map((section) => {
      const items = section.sentences
        .filter((s) => !(s.kind === 'fact' && s.rowIds.length === 0))
        .map((sentence) => {
          const chips =
            sentence.rowIds.length > 0
              ? `<span class="chips">${sentence.rowIds
                  .slice(0, 6)
                  .map((id) => `<span class="chip">[${escapeHtml(id.slice(0, 6))}]</span>`)
                  .join('')}${
                  sentence.rowIds.length > 6
                    ? `<span class="chip chip-more">+${sentence.rowIds.length - 6} more</span>`
                    : ''
                }</span>`
              : ''
          return `<div class="card">${escapeHtml(sentence.text)} ${chips}</div>`
        })
        .join('')

      return `
        <section class="section">
          <h2>${escapeHtml(section.heading)}</h2>
          ${items}
        </section>
      `
    })
    .join('')

  const sourcesHtml =
    briefing.sources.length > 0
      ? `
        <div class="footer-block">
          <h3>Sources &amp; licences</h3>
          <ul>
            ${briefing.sources
              .map(
                (src) =>
                  `<li><strong>${escapeHtml(src.label)}</strong> (${escapeHtml(src.licence)}) &middot; ${escapeHtml(src.credit)}</li>`,
              )
              .join('')}
          </ul>
        </div>
      `
      : ''

  const limitationsHtml =
    displayLimitations.length > 0
      ? `
        <div class="notes-box">
          <h3>Important notes</h3>
          <ul>
            ${displayLimitations.map((lim) => `<li>${escapeHtml(cleanApiLabel(lim))}</li>`).join('')}
          </ul>
        </div>
      `
      : ''

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Lato', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      line-height: 1.5;
      font-size: 13px;
    }
    .header {
      background: #081D3F;
      color: #FFFFFF;
      padding: 20px 24px;
      border-radius: 10px;
      margin-bottom: 20px;
    }
    .brand {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #7CC4FA;
    }
    .header h1 {
      margin: 8px 0 6px;
      font-size: 19px;
      line-height: 1.3;
      font-weight: 800;
      color: #FFFFFF;
    }
    .meta {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      color: #BAE6FD;
    }
    .section {
      margin-bottom: 18px;
    }
    .section h2 {
      margin: 0 0 8px;
      font-size: 11.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #0A3D7A;
    }
    .card {
      border: 1px solid #C7DCFA;
      background: #F4F8FF;
      border-radius: 8px;
      padding: 10px 13px;
      margin-bottom: 8px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .chips {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-left: 4px;
      vertical-align: baseline;
    }
    .chip {
      display: inline-block;
      border: 1px solid #C7DCFA;
      background: #E2EEFF;
      color: #0A3D7A;
      border-radius: 9999px;
      padding: 1px 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10px;
      font-weight: 700;
    }
    .chip-more {
      background: #FFFFFF;
      color: #475569;
    }
    .footer-block {
      border-top: 1px solid #C7DCFA;
      padding-top: 14px;
      margin-top: 18px;
      font-size: 11.5px;
      color: #334155;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .footer-block h3, .notes-box h3 {
      margin: 0 0 6px;
      font-size: 12px;
      font-weight: 800;
      color: #081D3F;
    }
    .footer-block ul, .notes-box ul {
      margin: 0;
      padding-left: 18px;
    }
    .footer-block li, .notes-box li {
      margin-bottom: 4px;
    }
    .notes-box {
      margin-top: 12px;
      border: 1px solid #F59E0B66;
      background: #FFFBEB;
      border-radius: 8px;
      padding: 10px 13px;
      font-size: 11.5px;
      color: #334155;
      break-inside: avoid;
      page-break-inside: avoid;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">POSEIDON &middot; Maritime Intelligence for Nigerian Waters</div>
    <h1>${title}</h1>
    <p class="meta">Generated ${generatedAt} &middot; All times UTC</p>
  </div>
  ${sectionsHtml}
  ${sourcesHtml}
  ${limitationsHtml}
</body>
</html>`

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe)
    window.print()
    return
  }

  doc.open()
  doc.write(html)
  doc.close()

  const win = iframe.contentWindow
  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
    }, 300)
  }

  win.onafterprint = cleanup
  window.setTimeout(() => {
    win.focus()
    win.print()
  }, 120)
}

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

  // Tag <body> while briefing modal is open so @media print hides #root and paginates the full document cleanly
  useEffect(() => {
    document.body.classList.toggle('poseidon-printing-briefing', open)
    return () => {
      document.body.classList.remove('poseidon-printing-briefing')
    }
  }, [open])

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
          data-briefing-overlay
          className="fixed inset-0 z-50 bg-[var(--navy-900)]/75 backdrop-blur-sm"
        />
        <Dialog.Content
          data-lenis-prevent
          data-briefing-sheet
          className="fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[calc(100vw-24px)] max-w-[800px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-float)] focus:outline-none"
        >
          {briefing && (
            <>
              {/* Navy A4 Header Band */}
              <div className="relative bg-[var(--navy-900)] p-4 text-[var(--white)] sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <LogoLockup variant="dark" size={24} />
                  <div className="flex shrink-0 items-center gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => speak(buildBriefingSpeech(briefing))}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--white)]/25 bg-[var(--white)]/10 px-3 py-1.5 text-[12px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--white)]/20 sm:px-3.5 sm:py-2 sm:text-[13px]"
                    >
                      <Icon icon={ICONS.volume2} width={14} height={14} aria-hidden="true" />
                      <span className="hidden sm:inline">Read aloud</span>
                      <span className="sm:hidden">Read</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => printBriefingDocument(briefing)}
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
                            className="rounded-[10px] border border-[var(--blue-200)]/70 bg-[var(--blue-50)]/45 px-3.5 py-2.5 print:break-inside-avoid"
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
                <div className="space-y-3 border-t border-[var(--blue-200)] pt-5 text-[12px] text-[var(--ink-600)] print:break-inside-avoid">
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
