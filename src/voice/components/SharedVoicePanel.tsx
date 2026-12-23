import { useCallback, useEffect, useRef } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Icon } from '@iconify/react'
import { ICONS } from '../../lib/icons'
import {
  speak,
  stopSpeaking,
  switchVoiceGender,
  useIsSpeaking,
  useTapToSpeak,
} from '../../hooks/useTapToSpeak'
import {
  UseAskMutation,
  useGeneralChatMutation,
  UseTranscribeMutation,
  useVoiceSessionMutation,
} from '../../services/mutations/ai'
import { useCyberAssistMutation } from '../../services/mutations/cyber'
import { getApiErrorMessage } from '../../services/utils'
import { useLandingStore } from '../../state/useLandingStore'
import { usePlatformStore } from '../../state/usePlatformStore'
import { useWorkspaceStore } from '../../state/useWorkspaceStore'
import { useVoiceSessionStore, type SharedVoiceStatus } from '../../state/useVoiceSessionStore'

const STATUS_LABEL: Record<SharedVoiceStatus, string> = {
  idle: 'Ready · Tap mic to speak',
  listening: 'Listening · Speak naturally',
  checking: 'Checking · Processing request',
  speaking: 'Speaking · Tap Interrupt to barge in',
  interrupted: 'Interrupted · Ready for follow-up',
  muted: 'Muted · Microphone paused',
  ended: 'Session ended',
  unavailable: 'Voice unavailable · Use Type instead',
}

/**
 * Shared Conversational Voice Panel (Phase 5).
 * Works across Ask Poseidon, Marine, and Cyber with all 8 voice states,
 * live waveform, barge-in interruption, captions, and Type-instead fallback.
 */
export function SharedVoicePanel() {
  const panelOpen = useVoiceSessionStore((s) => s.panelOpen)
  const status = useVoiceSessionStore((s) => s.status)
  const activeDomain = useVoiceSessionStore((s) => s.activeDomain)
  const muted = useVoiceSessionStore((s) => s.muted)
  const userCaption = useVoiceSessionStore((s) => s.userCaption)
  const assistantCaption = useVoiceSessionStore((s) => s.assistantCaption)
  const errorMessage = useVoiceSessionStore((s) => s.errorMessage)

  const closePanel = useVoiceSessionStore((s) => s.closePanel)
  const setStatus = useVoiceSessionStore((s) => s.setStatus)
  const setSessionId = useVoiceSessionStore((s) => s.setSessionId)
  const setMuted = useVoiceSessionStore((s) => s.setMuted)
  const setUserCaption = useVoiceSessionStore((s) => s.setUserCaption)
  const setAssistantCaption = useVoiceSessionStore((s) => s.setAssistantCaption)
  const setUnavailable = useVoiceSessionStore((s) => s.setUnavailable)

  const currentDomain = usePlatformStore((s) => s.activeDomain)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const voiceGender = useWorkspaceStore((s) => s.voiceGender)
  const isSpeaking = useIsSpeaking()

  const { voiceSessionMutationAsync } = useVoiceSessionMutation()
  const { transcribeMutationAsync } = UseTranscribeMutation()
  const { generalChatMutationAsync } = useGeneralChatMutation()
  const { askMutationAsync } = UseAskMutation()
  const { cyberAssistMutationAsync } = useCyberAssistMutation()

  const abortRef = useRef<AbortController | null>(null)
  const domain = activeDomain ?? currentDomain

  // Sync Web Speech API speaking state into voice panel status
  useEffect(() => {
    if (!panelOpen) return
    if (isSpeaking && status !== 'speaking') {
      setStatus('speaking')
    } else if (!isSpeaking && status === 'speaking') {
      setStatus('idle')
    }
  }, [isSpeaking, panelOpen, setStatus, status])

  // Start backend voice session when panel opens for an authorised domain
  useEffect(() => {
    if (!panelOpen || domain === 'airspace') return
    let cancelled = false

    void voiceSessionMutationAsync({ domain })
      .then((res) => {
        if (!cancelled && res?.data?.sessionId) {
          setSessionId(res.data.sessionId)
        }
      })
      .catch(() => {
        // Browser speech + /api/transcribe remain usable even if live voice session endpoint is not up yet
      })

    return () => {
      cancelled = true
    }
  }, [domain, panelOpen, setSessionId, voiceSessionMutationAsync])

  const processTranscript = useCallback(
    async (text: string) => {
      const clean = text.trim()
      if (!clean) {
        setStatus('idle')
        return
      }

      setUserCaption(clean)
      setStatus('checking')
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      try {
        let replyText = ''
        if (domain === 'marine') {
          const res = await askMutationAsync({ question: clean })
          replyText = res?.data?.speech || res?.data?.summary || ''
        } else if (domain === 'cyber') {
          const res = await cyberAssistMutationAsync({
            payload: { message: clean },
            signal: controller.signal,
          })
          replyText =
            res?.data?.targetSummary ||
            res?.data?.nextSteps?.[0] ||
            'Cyber check completed. Review the evidence and limitations in the workspace.'
        } else {
          const res = await generalChatMutationAsync({
            payload: { message: clean },
            signal: controller.signal,
          })
          replyText = res?.data?.summary || ''
        }

        if (controller.signal.aborted) return

        const finalReply =
          replyText || 'Request processed. Review the workspace for full details.'
        setAssistantCaption(finalReply)
        setStatus('speaking')
        speak(finalReply)
      } catch (err) {
        if (controller.signal.aborted) return
        setUnavailable(
          getApiErrorMessage(
            err,
            'Voice processing is currently unavailable. Use Type instead to continue in text.',
          ),
        )
      }
    },
    [
      askMutationAsync,
      cyberAssistMutationAsync,
      domain,
      generalChatMutationAsync,
      setAssistantCaption,
      setStatus,
      setUnavailable,
      setUserCaption,
    ],
  )

  const handleAudioReady = useCallback(
    async (audioBlob: Blob) => {
      setStatus('checking')
      try {
        const res = await transcribeMutationAsync(audioBlob)
        const text = res?.data?.text?.trim()
        if (!text) {
          setStatus('idle')
          return
        }
        await processTranscript(text)
      } catch (err) {
        setUnavailable(
          getApiErrorMessage(
            err,
            'Speech transcription is unavailable right now. Switch to Type instead.',
          ),
        )
      }
    },
    [processTranscript, setStatus, setUnavailable, transcribeMutationAsync],
  )

  const { isRecording, levels, start, stop, cancel } = useTapToSpeak({
    onAudioReady: handleAudioReady,
  })

  const handleInterrupt = () => {
    abortRef.current?.abort()
    stopSpeaking()
    if (isRecording) cancel()
    setStatus('interrupted')
  }

  const handleEndSession = () => {
    abortRef.current?.abort()
    stopSpeaking()
    if (isRecording) cancel()
    closePanel()
  }

  const handleMicToggle = () => {
    if (muted) {
      setMuted(false)
    }
    if (isSpeaking) {
      stopSpeaking()
    }
    if (isRecording) {
      stop()
    } else {
      setStatus('listening')
      void start()
    }
  }

  const handleMuteToggle = () => {
    if (!muted) {
      if (isRecording) cancel()
      stopSpeaking()
      setMuted(true)
    } else {
      setMuted(false)
    }
  }

  return (
    <Dialog.Root
      open={panelOpen}
      onOpenChange={(next) => {
        if (!next) handleEndSession()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--navy-900)]/75 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-24px)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-[24px] border border-[var(--white)]/15 bg-[var(--navy-900)] p-5 text-[var(--white)] shadow-[var(--shadow-float)] focus:outline-none sm:p-7">
          {/* Header */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <Dialog.Title className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--blue-300)]">
                Shared Voice · {domain}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[14px] font-semibold text-[var(--white)]">
                {STATUS_LABEL[status]}
              </Dialog.Description>
            </div>

            {/* Female | Male Toggle */}
            <div
              role="group"
              aria-label="Voice gender"
              className="inline-flex rounded-full border border-[var(--white)]/20 bg-[var(--navy-700)]/60 p-0.5 text-[11px] font-semibold"
            >
              <button
                type="button"
                onClick={() => switchVoiceGender('female')}
                className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                  voiceGender === 'female'
                    ? 'bg-[var(--white)] text-[var(--navy-900)]'
                    : 'text-[var(--blue-100)]'
                }`}
              >
                Female
              </button>
              <button
                type="button"
                onClick={() => switchVoiceGender('male')}
                className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                  voiceGender === 'male'
                    ? 'bg-[var(--white)] text-[var(--navy-900)]'
                    : 'text-[var(--blue-100)]'
                }`}
              >
                Male
              </button>
            </div>
          </div>

          {/* Central Audio-Reactive Waveform */}
          <div
            aria-hidden="true"
            className="mt-6 flex h-20 items-center justify-center gap-1 rounded-[16px] border border-[var(--white)]/12 bg-[var(--navy-700)]/35 px-4"
          >
            {levels.slice(0, 32).map((lvl, idx) => {
              const heightPct = muted || status === 'interrupted' || status === 'ended'
                ? 14
                : isRecording
                  ? Math.max(16, Math.round(lvl * 100))
                  : status === 'speaking'
                    ? reducedMotion
                      ? 45
                      : 25 + ((idx * 17) % 55)
                    : status === 'checking'
                      ? 30
                      : 16
              return (
                <span
                  key={idx}
                  style={{ height: `${heightPct}%` }}
                  className={`w-1 rounded-full transition-all duration-100 ${
                    status === 'unavailable'
                      ? 'bg-[var(--danger)]/60'
                      : isRecording
                        ? 'bg-[var(--blue-300)]'
                        : status === 'speaking'
                          ? 'bg-[var(--white)]'
                          : 'bg-[var(--blue-300)]/45'
                  }`}
                />
              )
            })}
          </div>

          {isRecording && (
            <p className="mt-2 text-center font-mono text-[11.5px] text-[var(--blue-300)]">
              Recording · Max 15s
            </p>
          )}

          {/* Live Captions */}
          <div className="mt-4 space-y-2 rounded-[14px] border border-[var(--white)]/12 bg-[var(--navy-700)]/25 p-3.5 text-[13px]">
            {errorMessage && status === 'unavailable' ? (
              <p role="alert" className="text-[var(--warning-bg)]">
                {errorMessage}
              </p>
            ) : (
              <>
                <p className="text-[var(--blue-100)]">
                  <strong className="text-[var(--blue-300)]">You:</strong>{' '}
                  {userCaption || 'Tap the microphone below and speak naturally…'}
                </p>
                {assistantCaption && (
                  <p className="text-[var(--white)]">
                    <strong className="text-[var(--blue-300)]">Poseidon:</strong>{' '}
                    {assistantCaption}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Voice Controls: Mic, Mute, Interrupt, Type instead, End */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleMicToggle}
              aria-label={isRecording ? 'Stop and send voice input' : 'Start speaking'}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors ${
                isRecording
                  ? 'bg-[var(--danger)] text-[var(--white)]'
                  : 'bg-[var(--blue-600)] text-[var(--white)] hover:bg-[var(--blue-500)]'
              }`}
            >
              <Icon
                icon={isRecording ? ICONS.square : ICONS.mic}
                width={15}
                height={15}
                aria-hidden="true"
              />
              {isRecording ? 'Send audio' : 'Speak'}
            </button>

            <button
              type="button"
              onClick={handleMuteToggle}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--white)]/20 bg-[var(--navy-700)]/50 px-3.5 py-2 text-[12.5px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)]"
            >
              <Icon
                icon={muted ? ICONS.volumeX : ICONS.volume2}
                width={14}
                height={14}
                aria-hidden="true"
              />
              {muted ? 'Unmute' : 'Mute'}
            </button>

            {(status === 'speaking' || status === 'checking') && (
              <button
                type="button"
                onClick={handleInterrupt}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--warning-fg)]/40 bg-[var(--warning-bg)] px-3.5 py-2 text-[12.5px] font-bold text-[var(--ink-900)]"
              >
                Interrupt
              </button>
            )}

            <button
              type="button"
              onClick={handleEndSession}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--white)]/20 bg-transparent px-3.5 py-2 text-[12.5px] font-semibold text-[var(--blue-100)] hover:bg-[var(--white)]/10"
            >
              Type instead
            </button>

            <button
              type="button"
              onClick={handleEndSession}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--white)]/12 px-3.5 py-2 text-[12.5px] font-semibold text-[var(--white)] hover:bg-[var(--danger)]"
            >
              End
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
