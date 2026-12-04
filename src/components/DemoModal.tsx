import * as Dialog from '@radix-ui/react-dialog'
import { Icon } from '@iconify/react'
import { ICONS } from '../lib/icons'
import { useLandingStore } from '../state/useLandingStore'
import { ForReviewChip } from './ForReviewChip'
import { Button } from './Button'
import { scrollToAnchor } from '../hooks/useLenis'

const DEMO_STEPS = [
  {
    time: '0:00',
    title: 'Plain-English question',
    detail: 'Analyst asks: "Which vessels switched off AIS inside our EEZ in the last 90 days?"',
  },
  {
    time: '0:18',
    title: 'Linked map & results table',
    detail: 'Clicking row R-014 highlights the dashed amber AIS gap line on the offline Nigerian EEZ chart.',
  },
  {
    time: '0:42',
    title: 'Sources panel opened',
    detail: 'Shows exact tool (ais_gaps), arguments, Global Fishing Watch (CC BY-NC 4.0) licence, and threshold citation.',
  },
  {
    time: '1:05',
    title: '5 NM inshore-zone check',
    detail: 'Analyst queries trawling inside the 5 NM coastal strip (Sea Fisheries Regulations 1992).',
  },
  {
    time: '1:20',
    title: 'Cited briefing & PDF export',
    detail: 'One-click briefing with sentence-level citation chips and offline-ready PDF export.',
  },
]

export function DemoModal() {
  const open = useLandingStore((s) => s.demoModalOpen)
  const setOpen = useLandingStore((s) => s.setDemoModalOpen)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--navy-900)]/70 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,620px)] -translate-x-1/2 -translate-y-1/2 rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] p-6 shadow-[var(--shadow-float)] focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="section-label">90-Second Demo Walkthrough</p>
              <Dialog.Title className="mt-1 text-[20px] font-bold text-[var(--navy-700)]">
                Ask, See, Detect, Report — offline-ready
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close demo walkthrough"
                className="rounded-lg p-1.5 text-[var(--ink-500)] hover:bg-[var(--blue-100)] hover:text-[var(--navy-700)] cursor-pointer"
              >
                <Icon icon={ICONS.x} width={20} height={20} aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description className="mt-2 text-[14px] text-[var(--ink-600)]">
            Every step of the NIMASA BEAP hackathon demonstration runs from prepared fixtures with zero internet dependency. All times UTC.
          </Dialog.Description>

          <ol className="mt-5 space-y-3">
            {DEMO_STEPS.map((step) => (
              <li
                key={step.time}
                className="flex items-start gap-3 rounded-[10px] border border-[var(--blue-200)] bg-[var(--blue-50)] p-3"
              >
                <span className="mt-0.5 rounded-md bg-[var(--navy-900)] px-2 py-0.5 font-mono text-[12px] font-semibold text-[var(--white)] tabular-nums">
                  {step.time}
                </span>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-bold text-[var(--ink-900)]">
                      {step.title}
                    </span>
                    {step.time === '0:18' && <ForReviewChip />}
                  </div>
                  <p className="mt-0.5 text-[13px] text-[var(--ink-600)]">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--blue-200)] pt-4">
            <span className="text-[12px] text-[var(--ink-500)]">
              Illustrative demo sequence • All times UTC
            </span>
            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setOpen(false)
                  scrollToAnchor('#how-it-works')
                }}
              >
                Explore interactive walkthrough
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setOpen(false)
                  scrollToAnchor('#cta')
                }}
              >
                Request pilot access
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
