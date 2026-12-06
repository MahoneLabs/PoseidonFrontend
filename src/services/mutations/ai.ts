import { useMutation, useQueryClient } from '@tanstack/react-query'
import { aiService } from '../index'
import { AI_QUERY_KEYS } from '../queries/ai'
import type { AskPayload, CreateBriefingPayload } from '../types'
import { getApiErrorMessage } from '../utils'
import { showPoseidonToast } from '../../utils/toast'

// ── Ask Poseidon (POST /api/ask) ──────────────────────────────────────────────
export const UseAskMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: askIsPending,
    mutate: askMutation,
    mutateAsync: askMutationAsync,
    data: askData,
    error: askError,
    reset: resetAsk,
  } = useMutation({
    mutationFn: async (payload: AskPayload) => await aiService.askService(payload),
    onSuccess: (res) => {
      if (res?.data?.id) {
        void queryClient.invalidateQueries({
          queryKey: [AI_QUERY_KEYS.GET_ANSWER_EVENTS, res.data.id],
        })
      }
    },
    onError: (error: unknown) => {
      showPoseidonToast('error', getApiErrorMessage(error, 'Failed to get an answer from Poseidon.'))
    },
  })

  return {
    askIsPending,
    askMutation,
    askMutationAsync,
    askData,
    askError,
    resetAsk,
  }
}

// ── Create Briefing (POST /api/briefings) ─────────────────────────────────────
export const UseCreateBriefingMutation = () => {
  const {
    isPending: createBriefingIsPending,
    mutate: createBriefingMutation,
    mutateAsync: createBriefingMutationAsync,
    data: briefingData,
    error: briefingError,
    reset: resetBriefing,
  } = useMutation({
    mutationFn: async (payload: CreateBriefingPayload) =>
      await aiService.createBriefingService(payload),
    onSuccess: (res) => {
      showPoseidonToast('success', res?.message || 'Briefing generated successfully.')
    },
    onError: (error: unknown) => {
      showPoseidonToast('error', getApiErrorMessage(error, 'Failed to generate briefing.'))
    },
  })

  return {
    createBriefingIsPending,
    createBriefingMutation,
    createBriefingMutationAsync,
    briefingData,
    briefingError,
    resetBriefing,
  }
}

// ── Transcribe Voice Note (POST /api/transcribe) ──────────────────────────────
export const UseTranscribeMutation = () => {
  const {
    isPending: transcribeIsPending,
    mutate: transcribeMutation,
    mutateAsync: transcribeMutationAsync,
    data: transcribeData,
    error: transcribeError,
    reset: resetTranscribe,
  } = useMutation({
    mutationFn: async (audioBlob: Blob) => await aiService.transcribeService(audioBlob),
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(
          error,
          "Voice input isn't available right now. Please type your question instead.",
        ),
      )
    },
  })

  return {
    transcribeIsPending,
    transcribeMutation,
    transcribeMutationAsync,
    transcribeData,
    transcribeError,
    resetTranscribe,
  }
}
