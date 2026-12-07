import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { showPoseidonToast } from '../utils/toast'
import { useWorkspaceStore, type VoiceGender } from '../state/useWorkspaceStore'

const MAX_RECORDING_MS = 15_000
const MAX_AUDIO_BYTES = 1_000_000 // 1 MB backend limit
const WAVEFORM_BARS = 48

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
let speechSessionId = 0
let speakingPollTimer: number | null = null
let activeChunks: string[] = []
let activeChunkIndex = 0
const speakingListeners = new Set<() => void>()

function clearSpeakingPoll() {
  if (speakingPollTimer !== null) {
    window.clearInterval(speakingPollTimer)
    speakingPollTimer = null
  }
}

function setSpeakingState(next: boolean) {
  if (!next) clearSpeakingPoll()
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

const FEMALE_VOICE_HINTS = [
  'ezinne',
  'female',
  'samantha',
  'zira',
  'aria',
  'jenny',
  'sonia',
  'hazel',
  'libby',
  'karen',
  'moira',
  'tessa',
  'victoria',
  'susan',
  'ava',
  'allison',
  'fiona',
  'serena',
  'kate',
  'google uk english female',
]

const MALE_VOICE_HINTS = [
  'abeo',
  'male',
  'daniel',
  'david',
  'george',
  'mark',
  'ryan',
  'alex',
  'oliver',
  'arthur',
  'guy',
  'christopher',
  'james',
  'william',
  'fred',
  'rishi',
  'aaron',
  'google uk english male',
]

function matchesGender(voice: SpeechSynthesisVoice, gender: VoiceGender): boolean {
  const name = voice.name.toLowerCase()
  const hints = gender === 'male' ? MALE_VOICE_HINTS : FEMALE_VOICE_HINTS
  const oppositeHints = gender === 'male' ? FEMALE_VOICE_HINTS : MALE_VOICE_HINTS
  if (hints.some((h) => name.includes(h))) {
    // Guard against "female" matching substring "male"
    if (gender === 'male' && name.includes('female')) return false
    return true
  }
  return false && !oppositeHints.length
}

function selectPreferredVoice(
  synth: SpeechSynthesis,
  gender: VoiceGender,
): { voice?: SpeechSynthesisVoice; matchedGender: boolean } {
  const voices = synth.getVoices()
  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))

  const buckets = [
    englishVoices.filter((v) => v.lang.toLowerCase().startsWith('en-ng')),
    englishVoices.filter((v) => v.lang.toLowerCase() === 'en-gb'),
    englishVoices.filter((v) => v.lang.toLowerCase() === 'en-us'),
    englishVoices,
  ]

  // 1. Prefer exact gender match in Nigerian English -> en-GB -> en-US -> any English
  for (const bucket of buckets) {
    const match = bucket.find((v) => matchesGender(v, gender))
    if (match) return { voice: match, matchedGender: true }
  }

  // 2. Fallback to best English voice available
  for (const bucket of buckets) {
    if (bucket.length > 0) return { voice: bucket[0], matchedGender: false }
  }

  return { voice: undefined, matchedGender: false }
}

/**
 * Stops any ongoing Web Speech API readout immediately.
 */
export function stopSpeaking(): void {
  speechSessionId += 1
  activeChunks = []
  activeChunkIndex = 0
  setSpeakingState(false)
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    // Ignore browser speechSynthesis quirks
  }
}

function speakFromChunk(chunks: string[], startIndex: number, gender: VoiceGender): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const remaining = chunks.slice(startIndex)
  if (remaining.length === 0) {
    activeChunks = []
    activeChunkIndex = 0
    setSpeakingState(false)
    return
  }

  try {
    const synth = window.speechSynthesis
    const mySession = ++speechSessionId
    clearSpeakingPoll()
    synth.cancel()

    activeChunks = chunks
    activeChunkIndex = startIndex

    const { voice: preferredVoice, matchedGender } = selectPreferredVoice(synth, gender)
    setSpeakingState(true)

    remaining.forEach((chunk, offset) => {
      const absoluteIdx = startIndex + offset
      const utterance = new SpeechSynthesisUtterance(chunk)
      if (preferredVoice) {
        utterance.voice = preferredVoice
        utterance.lang = preferredVoice.lang
      } else {
        utterance.lang = 'en-NG'
      }
      utterance.rate = 1.0
      utterance.pitch = matchedGender ? 1.0 : gender === 'male' ? 0.88 : 1.08

      utterance.onstart = () => {
        if (mySession === speechSessionId) {
          activeChunkIndex = absoluteIdx
        }
      }

      if (offset === remaining.length - 1) {
        utterance.onend = () => {
          if (mySession === speechSessionId) {
            activeChunks = []
            activeChunkIndex = 0
            setSpeakingState(false)
          }
        }
      }
      utterance.onerror = () => {
        if (mySession === speechSessionId) {
          activeChunks = []
          activeChunkIndex = 0
          setSpeakingState(false)
        }
      }

      synth.speak(utterance)
    })

    const startedAt = Date.now()
    speakingPollTimer = window.setInterval(() => {
      if (mySession !== speechSessionId) {
        clearSpeakingPoll()
        return
      }
      if (Date.now() - startedAt > 1200 && !synth.speaking && !synth.pending) {
        activeChunks = []
        activeChunkIndex = 0
        setSpeakingState(false)
      }
    }, 500)
  } catch {
    activeChunks = []
    activeChunkIndex = 0
    setSpeakingState(false)
  }
}

/**
 * Switches between Female and Male voice immediately — if Poseidon is currently
 * reading aloud, it seamlessly continues from the current sentence in the new voice.
 */
export function switchVoiceGender(nextGender: VoiceGender): void {
  useWorkspaceStore.getState().setVoiceGender(nextGender)
  if (speakingState && activeChunks.length > 0) {
    speakFromChunk(activeChunks, activeChunkIndex, nextGender)
  }
}

/**
 * Reads Poseidon text aloud using the browser's SpeechSynthesis API.
 * Prefers Nigerian English (en-NG, e.g. Microsoft Edge's Abeo/Ezinne), then en-GB / en-US / en.
 * Automatically chunks long explanations and guards session IDs so Stop always stays visible.
 */
export function speak(text?: string | null): void {
  if (!text || !text.trim()) return
  const chunks = chunkSpeechText(text)
  if (chunks.length === 0) {
    stopSpeaking()
    return
  }
  const gender = useWorkspaceStore.getState().voiceGender
  speakFromChunk(chunks, 0, gender)
}

export interface UseTapToSpeakOptions {
  onAudioReady: (audioBlob: Blob) => void | Promise<void>
  maxDurationMs?: number
}

const EMPTY_LEVELS = Array.from({ length: WAVEFORM_BARS }, () => 0)

/**
 * Tap-to-speak voice recorder hook for POST /api/transcribe.
 * Captures real-time microphone amplitude levels for live waveform bars,
 * supports cancel (discard) or stop (transcribe), and auto-stops at 15 seconds.
 */
export function useTapToSpeak({
  onAudioReady,
  maxDurationMs = MAX_RECORDING_MS,
}: UseTapToSpeakOptions) {
  const [isRecording, setIsRecording] = useState(false)
  const [levels, setLevels] = useState<number[]>(EMPTY_LEVELS)

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRafRef = useRef<number | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const cancelledRef = useRef(false)
  const autoStopTimerRef = useRef<number | null>(null)
  const onAudioReadyRef = useRef(onAudioReady)

  useEffect(() => {
    onAudioReadyRef.current = onAudioReady
  }, [onAudioReady])

  const isSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'

  const clearTimersAndAudio = useCallback(() => {
    if (autoStopTimerRef.current !== null) {
      window.clearTimeout(autoStopTimerRef.current)
      autoStopTimerRef.current = null
    }
    if (analyserRafRef.current !== null) {
      window.cancelAnimationFrame(analyserRafRef.current)
      analyserRafRef.current = null
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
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

  const finishRecorder = useCallback(
    (discard: boolean) => {
      cancelledRef.current = discard
      clearTimersAndAudio()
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
      setLevels(EMPTY_LEVELS)
    },
    [clearTimersAndAudio, releaseStream],
  )

  const stop = useCallback(() => finishRecorder(false), [finishRecorder])
  const cancel = useCallback(() => finishRecorder(true), [finishRecorder])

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

    stopSpeaking()

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []
      cancelledRef.current = false

      // Set up real-time Web Audio Analyser for live waveform bars
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (AudioCtx) {
          const ctx = new AudioCtx()
          const source = ctx.createMediaStreamSource(stream)
          const analyser = ctx.createAnalyser()
          analyser.fftSize = 256
          source.connect(analyser)
          audioCtxRef.current = ctx

          const dataArray = new Uint8Array(analyser.fftSize)
          let lastSampleAt = 0

          const sampleWaveform = (now: number) => {
            if (!audioCtxRef.current) return
            if (now - lastSampleAt >= 55) {
              lastSampleAt = now
              analyser.getByteTimeDomainData(dataArray)
              let sumSquares = 0
              for (let i = 0; i < dataArray.length; i++) {
                const v = (dataArray[i] - 128) / 128
                sumSquares += v * v
              }
              const rms = Math.sqrt(sumSquares / dataArray.length)
              // Boost speech sensitivity cleanly into 0..1 range
              const normalized = rms < 0.015 ? 0 : Math.min(1, rms * 5.2)
              setLevels((prev) => [...prev.slice(1), normalized])
            }
            analyserRafRef.current = window.requestAnimationFrame(sampleWaveform)
          }

          analyserRafRef.current = window.requestAnimationFrame(sampleWaveform)
        }
      } catch {
        // Fallback silently if AudioContext is unavailable; recording still works
      }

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
        clearTimersAndAudio()
        releaseStream()
        recorderRef.current = null
        setIsRecording(false)
        setLevels(EMPTY_LEVELS)

        if (cancelledRef.current) {
          chunksRef.current = []
          return
        }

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
        clearTimersAndAudio()
        releaseStream()
        recorderRef.current = null
        setIsRecording(false)
        setLevels(EMPTY_LEVELS)
        showPoseidonToast(
          'error',
          'Could not record audio. Please check microphone permissions or type your question.',
        )
      }

      recorder.start()
      setIsRecording(true)
      setLevels(EMPTY_LEVELS)

      autoStopTimerRef.current = window.setTimeout(() => {
        stop()
      }, maxDurationMs)
    } catch (err: unknown) {
      clearTimersAndAudio()
      releaseStream()
      setIsRecording(false)
      setLevels(EMPTY_LEVELS)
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
  }, [clearTimersAndAudio, isSupported, maxDurationMs, releaseStream, stop])

  const toggle = useCallback(() => {
    if (isRecording) {
      stop()
    } else {
      void start()
    }
  }, [isRecording, start, stop])

  useEffect(() => {
    return () => {
      cancelledRef.current = true
      clearTimersAndAudio()
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop()
        } catch {
          // Ignore
        }
      }
      releaseStream()
    }
  }, [clearTimersAndAudio, releaseStream])

  return {
    isSupported,
    isRecording,
    levels,
    start,
    stop,
    cancel,
    toggle,
  }
}
