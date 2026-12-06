import * as Dialog from '@radix-ui/react-dialog'
import { Icon } from '@iconify/react'
import { ICONS } from '../lib/icons'
import { useWorkspaceStore } from '../state/useWorkspaceStore'

const VOICE_COMMANDS_GUIDE = [
  {
    say: '"Zoom to Bonny", "Take me to the Niger Delta", "Show Lagos"',
    effect: 'Fly the map to a Nigerian port or maritime zone',
  },
  {
    say: '"Zoom in" / "Zoom out"',
    effect: 'Adjust the map zoom level',
  },
  {
    say: '"Show the map", "Show results", "Show sources"',
    effect: 'Switch between Map view, Results table, and Sources & rules',
  },
  {
    say: '"Make a briefing"',
    effect: 'Generate a printable briefing for the latest answer',
  },
  {
    say: '"Next page" / "Load more"',
    effect: 'Load the next page of vessel results',
  },
  {
    say: '"Read it out"',
    effect: 'Read the latest answer summary aloud',
  },
  {
    say: '"Stop" / "Cancel"',
    effect: 'Stop reading aloud immediately',
  },
  {
    say: '"New chat" / "Start over"',
    effect: 'Clear the current thread and start a fresh chat',
  },
  {
    say: '"What can I say"',
    effect: 'Open this voice commands reference',
  },
]

export function VoiceHelpModal() {
  const open = useWorkspaceStore((s) => s.voiceHelpOpen)
  const setOpen = useWorkspaceStore((s) => s.setVoiceHelpOpen)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay
          data-lenis-prevent
          className="fixed inset-0 z-50 bg-[var(--navy-900)]/60 backdrop-blur-xs"
        />
        <Dialog.Content
          data-lenis-prevent
          className="fixed left-1/2 top-1/2 z-50 max-h-[88dvh] w-[calc(100vw-24px)] max-w-[560px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-float)] focus:outline-none"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[var(--blue-200)] bg-[var(--navy-900)] px-5 py-4 text-[var(--white)]">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--blue-600)] text-[var(--white)]">
                <Icon icon={ICONS.mic} width={16} height={16} aria-hidden="true" />
              </span>
              <div>
                <Dialog.Title className="text-[16px] font-extrabold text-[var(--white)]">
                  Voice commands
                </Dialog.Title>
                <Dialog.Description className="text-[12px] text-[var(--blue-300)]">
                  Tap the mic, speak (up to 15 s), then tap again to stop.
                </Dialog.Description>
              </div>
            </div>

            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close voice commands help"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--white)]/20 text-[var(--white)] hover:bg-[var(--navy-700)]"
              >
                <Icon icon={ICONS.x} width={17} height={17} aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="space-y-3 p-5">
            <p className="text-[13px] text-[var(--ink-600)]">
              Speak a full maritime question to fill the question box (you can edit before sending),
              or say any command below to act straight away:
            </p>

            <div className="divide-y divide-[var(--blue-200)] rounded-[12px] border border-[var(--blue-200)]">
              {VOICE_COMMANDS_GUIDE.map((item) => (
                <div key={item.say} className="px-3.5 py-2.5 text-[13px]">
                  <p className="font-bold text-[var(--navy-900)]">{item.say}</p>
                  <p className="mt-0.5 text-[12px] text-[var(--ink-600)]">{item.effect}</p>
                </div>
              ))}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
