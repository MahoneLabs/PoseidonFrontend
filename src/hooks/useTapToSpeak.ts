import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { showPoseidonToast } from '../utils/toast'

const MAX_RECORDING_MS = 15_000
const MAX_AUDIO_BYTES = 1_000_000 // 1 MB backend limit

const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/ogg',
  'audio/mp4',
]

function pickRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined
  }
  return PREFERRED_MIME_TYPES.find((mime) => MediaRecorder.isTypeSupported(mime))
}

// ── Reactive speaking state store ─────────────────────────────────────────────
let speakingState = false
const speakingListeners = new Set<() => void>()

function setSpeakingState(next: boolean) {
  if (speakingState === next) return
  speakingState = next
  for (const fn of speakingListeners) fn()
}

function subscribeSpeaking(listener: () => void) {
  speakingListeners.add(listener)
  return () => {
    speakingListeners.delete(listener)
  }
}

export function useIsSpeaking(): boolean {
  return useSyncExternalStore(
    subscribeSpeaking,
    () => speakingState,
    () => false,
  )
}

/**
 * Splits long narration into natural sentence chunks (~220 chars max) so Chrome/Edge
 * SpeechSynthesis never silently truncates multi-paragraph explanations.
 */
function chunkSpeechText(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return []

  const sentences = cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [cleaned]
  const chunks: string[] = []
  let current = ''

  for (const raw of sentences) {
    const sentence = raw.trim()
    if (!sentence) continue
    if (current && current.length + sentence.length + 1 > 220) {
      chunks.push(current)
      current = sentence
    } else {
      current = current ? `${current} ${sentence}` : sentence
    }
  }
  if (current) chunks.push(current)
  return chunks
}

function selectPreferredVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | undefined {
  const voices = synth.getVoices()
  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-ng') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en-ng')) ??
    voices.find((v) => v.lang.toLowerCase() === 'en-gb') ??
    voices.find((v) => v.lang.toLowerCase() === 'en-us') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en'))
  )
}

/**
 * Stops any ongoing Web Speech API readout.
 */
export function stopSpeaking(): void {
  setSpeakingState(false)
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    // Ignore browser speechSynthesis quirks
  }
}

/**
 * Reads Poseidon text aloud using the browser's SpeechSynthesis API.
 * Prefers Nigerian English (en-NG, e.g. Microsoft Edge's Abeo/Ezinne), then en-GB / en-US / en.
 * Automatically chunks long explanations so the entire screen narration plays smoothly.
 */
export function speak(text?: string | null): void {
  if (!text || !text.trim()) return
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return

  try {
    const synth = window.speechSynthesis
    synth.cancel()

    const chunks = chunkSpeechText(text)
    if (chunks.length === 0) {
      setSpeakingState(false)
      return
    }

    const preferredVoice = selectPreferredVoice(synth)
    setSpeakingState(true)

    chunks.forEach((chunk, index) => {
      const utterance = new SpeechSynthesisUtterance(chunk)
      if (preferredVoice) {
        utterance.voice = preferredVoice
        utterance.lang = preferredVoice.lang
      } else {
        utterance.lang = 'en-NG'
      }
      utterance.rate = 1.0
      utterance.pitch = 1.0

      if (index === chunks.length - 1) {
        utterance.onend = () => setSpeakingState(false)
      }
      utterance.onerror = () => setSpeakingState(false)

      synth.speak(utterance)
    })
  } catch {
    setSpeakingState(false)
  }
}

export interface UseTapToSpeakOptions {
  onAudioReady: (audioBlob: Blob) => void | Promise<void>
  maxDurationMs?: number
}

/**
 * Tap-to-speak voice recorder hook for POST /api/transcribe.
 * Tap once to start, tap again to stop; auto-stops at 15 seconds.
 * Works on Chrome, Edge, Firefox, and Safari (over https:// or localhost).
 */
export function useTapToSpeak({
  onAudioReady,
  maxDurationMs = MAX_RECORDING_MS,
}: UseTapToSpeakOptions) {
  const [isRecording, setIsRecording] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const autoStopTimerRef = useRef<number | null>(null)
  const tickTimerRef = useRef<number | null>(null)
  const onAudioReadyRef = useRef(onAudioReady)

  useEffect(() => {
    onAudioReadyRef.current = onAudioReady
  }, [onAudioReady])

  const isSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'

  const clearTimers = useCallback(() => {
    if (autoStopTimerRef.current !== null) {
      window.clearTimeout(autoStopTimerRef.current)
      autoStopTimerRef.current = null
    }
    if (tickTimerRef.current !== null) {
      window.clearInterval(tickTimerRef.current)
      tickTimerRef.current = null
    }
  }, [])

  const releaseStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    clearTimers()
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop()
      } catch {
        releaseStream()
      }
    } else {
      releaseStream()
    }
    setIsRecording(false)
    setElapsedSeconds(0)
  }, [clearTimers, releaseStream])

  const start = useCallback(async () => {
    if (!isSupported) {
      showPoseidonToast(
        'error',
        'Voice recording is not supported in this browser. Please type your question instead.',
      )
      return
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      showPoseidonToast(
        'error',
        'Microphone access requires HTTPS or localhost. Please type your question instead.',
      )
      return
    }

    // Stop any speech readout before listening so the mic doesn't record Poseidon's own voice
    stopSpeaking()

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []

      const mimeType = pickRecorderMimeType()
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)

      recorderRef.current = recorder

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onstop = () => {
        clearTimers()
        releaseStream()
        recorderRef.current = null
        setIsRecording(false)
        setElapsedSeconds(0)

        const rawType = recorder.mimeType || mimeType || 'audio/webm'
        const baseType = rawType.split(';')[0].trim() || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: baseType })
        chunksRef.current = []

        if (blob.size === 0) return
        if (blob.size > MAX_AUDIO_BYTES) {
          showPoseidonToast(
            'error',
            'Voice clip was longer than 1 MB. Please keep recordings under 15 seconds.',
          )
          return
        }

        void onAudioReadyRef.current(blob)
      }

      recorder.onerror = () => {
        clearTimers()
        releaseStream()
        recorderRef.current = null
        setIsRecording(false)
        setElapsedSeconds(0)
        showPoseidonToast(
          'error',
          'Could not record audio. Please check microphone permissions or type your question.',
        )
      }

      recorder.start()
      setIsRecording(true)
      setElapsedSeconds(0)

      const startedAt = Date.now()
      tickTimerRef.current = window.setInterval(() => {
        setElapsedSeconds(Math.min(15, Math.floor((Date.now() - startedAt) / 1000)))
      }, 250)

      autoStopTimerRef.current = window.setTimeout(() => {
        stop()
      }, maxDurationMs)
    } catch (err: unknown) {
      releaseStream()
      setIsRecording(false)
      setElapsedSeconds(0)
      const isDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
      showPoseidonToast(
        'error',
        isDenied
          ? 'Microphone permission was denied. Allow mic access or type your question.'
          : 'Could not access the microphone. Please type your question instead.',
      )
    }
  }, [clearTimers, isSupported, maxDurationMs, releaseStream, stop])

  const toggle = useCallback(() => {
    if (isRecording) {
      stop()
    } else {
      void start()
    }
  }, [isRecording, start, stop])

  // Clean up mic tracks & timers on unmount
  useEffect(() => {
    return () => {
      clearTimers()
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop()
        } catch {
          // Ignore
        }
      }
      releaseStream()
    }
  }, [clearTimers, releaseStream])

  return {
    isSupported,
    isRecording,
    elapsedSeconds,
    maxSeconds: Math.round(maxDurationMs / 1000),
    start,
    stop,
    toggle,
  }
}
