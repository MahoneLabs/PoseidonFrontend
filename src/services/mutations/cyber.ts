import { useMutation, useQueryClient } from '@tanstack/react-query'
import { cyberService } from '../index'
import { CYBER_QUERY_KEYS } from '../queries/cyber'
import type {
  CyberAssistPayload,
  CyberObservationPayload,
  CyberOpsEventPayload,
  CyberRevokeIncidentPayload,
} from '../types'
import { getApiErrorMessage } from '../utils'
import { showPoseidonToast } from '../../utils/toast'

export interface RunCyberCheckInput {
  skillName: string
  confirmedPayload: Record<string, unknown> | FormData
  signal?: AbortSignal
}

// ── Cyber Assist (POST /skills/cyber/assist) ──────────────────────────────────
export const useCyberAssistMutation = () => {
  const {
    isPending: cyberAssistIsPending,
    mutate: cyberAssistMutation,
    mutateAsync: cyberAssistMutationAsync,
    data: cyberAssistData,
    error: cyberAssistError,
    reset: resetCyberAssist,
  } = useMutation({
    mutationFn: async ({
      payload,
      signal,
    }: {
      payload: CyberAssistPayload
      signal?: AbortSignal
    }) => await cyberService.assistService(payload, signal),
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Cyber assist is currently unavailable.'),
      )
    },
  })

  return {
    cyberAssistIsPending,
    cyberAssistMutation,
    cyberAssistMutationAsync,
    cyberAssistData,
    cyberAssistError,
    resetCyberAssist,
  }
}

// ── Execute Confirmed Cyber Check (POST /skills/cyber/{name}) ─────────────────
export const useRunCyberCheckMutation = () => {
  const {
    isPending: runCyberCheckIsPending,
    mutate: runCyberCheckMutation,
    mutateAsync: runCyberCheckMutationAsync,
    data: cyberCheckData,
    error: cyberCheckError,
    reset: resetCyberCheck,
  } = useMutation({
    mutationFn: async ({ skillName, confirmedPayload, signal }: RunCyberCheckInput) =>
      await cyberService.runCheckService(skillName, confirmedPayload, signal),
    onError: (error: unknown) => {
      if ((error as { name?: string })?.name === 'CanceledError') return
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Cyber check could not be completed. No findings were assumed.'),
      )
    },
  })

  return {
    runCyberCheckIsPending,
    runCyberCheckMutation,
    runCyberCheckMutationAsync,
    cyberCheckData,
    cyberCheckError,
    resetCyberCheck,
  }
}

// ── Record Cyber Observation (POST /cyber/ops/observations) ───────────────────
export const useCreateCyberObservationMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: createObservationIsPending,
    mutate: createObservationMutation,
    mutateAsync: createObservationMutationAsync,
  } = useMutation({
    mutationFn: async (payload: CyberObservationPayload) =>
      await cyberService.createObservationService(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [CYBER_QUERY_KEYS.OBSERVATIONS] })
    },
    onError: (error: unknown) => {
      showPoseidonToast('error', getApiErrorMessage(error, 'Failed to record cyber observation.'))
    },
  })

  return {
    createObservationIsPending,
    createObservationMutation,
    createObservationMutationAsync,
  }
}

// ── Record Cyber Ops Event (POST /cyber/ops/events) ───────────────────────────
export const useCreateCyberOpsEventMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: createOpsEventIsPending,
    mutate: createOpsEventMutation,
    mutateAsync: createOpsEventMutationAsync,
  } = useMutation({
    mutationFn: async (payload: CyberOpsEventPayload) =>
      await cyberService.createOpsEventService(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [CYBER_QUERY_KEYS.INCIDENTS] })
    },
    onError: (error: unknown) => {
      showPoseidonToast('error', getApiErrorMessage(error, 'Failed to record cyber ops event.'))
    },
  })

  return {
    createOpsEventIsPending,
    createOpsEventMutation,
    createOpsEventMutationAsync,
  }
}

// ── Revoke Incident Sessions (POST /cyber/ops/incidents/{event_id}/revoke) ────
export const useRevokeCyberIncidentMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: revokeIncidentIsPending,
    mutate: revokeIncidentMutation,
    mutateAsync: revokeIncidentMutationAsync,
  } = useMutation({
    mutationFn: async ({
      eventId,
      payload,
    }: {
      eventId: string
      payload: CyberRevokeIncidentPayload
    }) => await cyberService.revokeIncidentService(eventId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [CYBER_QUERY_KEYS.INCIDENTS] })
      showPoseidonToast('info', 'Incident sessions revoked.')
    },
    onError: (error: unknown) => {
      showPoseidonToast('error', getApiErrorMessage(error, 'Could not revoke incident sessions.'))
    },
  })

  return {
    revokeIncidentIsPending,
    revokeIncidentMutation,
    revokeIncidentMutationAsync,
  }
}
