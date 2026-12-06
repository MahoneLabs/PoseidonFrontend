import { Icon } from '@iconify/react'
import { ICONS } from '../lib/icons'

interface VoiceWaveformBarProps {
  levels: number[]
  onCancel: () => void
  onStop: () => void
}

/**
 * Live scrolling microphone waveform bar:
 * - Left: circular Cancel (X) button to discard recording
 * - Center: real-time dotted / vertical amplitude waveform reacting to speech
 * - Right: circular Stop (square) + blue Send/Transcribe action
 */
export function VoiceWaveformBar({ levels, onCancel, onStop }: VoiceWaveformBarProps) {
  return (
    <div
      role="status"
      aria-label="Recording voice note"
      className="flex w-full items-center gap-2 sm:gap-3"
    >
      <button
        type="button"
        onClick={onCancel}
        title="Cancel recording"
        aria-label="Cancel recording"
        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-100)] sm:h-10 sm:w-10"
      >
        <Icon icon={ICONS.x} width={16} height={16} aria-hidden="true" />
      </button>

      {/* Live scrolling dotted-to-bar waveform */}
      <div
        aria-hidden="true"
        className="flex h-9 min-w-0 flex-1 items-center justify-between gap-[3px] overflow-hidden px-2"
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
        }}
      >
        {levels.map((level, idx) => {
          const heightPx = Math.max(2.5, Math.round(2.5 + level * 25))
          const isActive = level > 0.04
          return (
            <span
              key={idx}
              className={`w-[2.5px] shrink-0 rounded-full transition-[height,background-color] duration-75 ${
                isActive ? 'bg-[var(--blue-600)]' : 'bg-[var(--ink-500)]/35'
              }`}
              style={{ height: `${heightPx}px` }}
            />
          )
        })}
      </div>

      <button
        type="button"
        onClick={onStop}
        title="Stop recording and transcribe"
        aria-label="Stop recording and transcribe"
        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-900)] transition-colors hover:bg-[var(--blue-100)] sm:h-10 sm:w-10"
      >
        <Icon icon={ICONS.square} width={12} height={12} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onStop}
        title="Finish and send voice note"
        aria-label="Finish and send voice note"
        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] sm:h-10 sm:w-10"
      >
        <Icon icon={ICONS.arrowRight} width={16} height={16} aria-hidden="true" />
      </button>
    </div>
  )
}
