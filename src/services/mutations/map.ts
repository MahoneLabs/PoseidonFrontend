import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mapService } from '../index'
import { MAP_QUERY_KEYS } from '../queries/map'
import type { MapSentinelPayload, MapSentinelPortPayload } from '../types'
import { getApiErrorMessage } from '../utils'
import { showPoseidonToast } from '../../utils/toast'

// ── Refresh Map Layers (Zones & Places) ───────────────────────────────────────
export const UseRefreshMapLayersMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: refreshMapLayersIsPending,
    mutate: refreshMapLayersMutation,
    mutateAsync: refreshMapLayersMutationAsync,
  } = useMutation({
    mutationFn: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [MAP_QUERY_KEYS.GET_MAP_ZONES] }),
        queryClient.invalidateQueries({ queryKey: [MAP_QUERY_KEYS.GET_MAP_PLACES] }),
      ])
    },
    onSuccess: () => {
      showPoseidonToast('info', 'Map zones and places refreshed.')
    },
  })

  return {
    refreshMapLayersIsPending,
    refreshMapLayersMutation,
    refreshMapLayersMutationAsync,
  }
}

// ── Query Copernicus / Sentinel Imagery by BBox (POST /api/map/sentinel) ──────
export const useMapSentinelMutation = () => {
  const {
    isPending: sentinelIsPending,
    mutate: sentinelMutation,
    mutateAsync: sentinelMutationAsync,
    data: sentinelData,
    error: sentinelError,
    reset: resetSentinel,
  } = useMutation({
    mutationFn: async ({
      payload,
      signal,
    }: {
      payload: MapSentinelPayload
      signal?: AbortSignal
    }) => await mapService.getSentinelService(payload, signal),
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Could not fetch Sentinel imagery for this area.'),
      )
    },
  })

  return {
    sentinelIsPending,
    sentinelMutation,
    sentinelMutationAsync,
    sentinelData,
    sentinelError,
    resetSentinel,
  }
}

// ── Query Copernicus / Sentinel Imagery by Port (POST /api/map/sentinel/port) ─
export const useMapSentinelPortMutation = () => {
  const {
    isPending: sentinelPortIsPending,
    mutate: sentinelPortMutation,
    mutateAsync: sentinelPortMutationAsync,
    data: sentinelPortData,
    error: sentinelPortError,
    reset: resetSentinelPort,
  } = useMutation({
    mutationFn: async ({
      payload,
      signal,
    }: {
      payload: MapSentinelPortPayload
      signal?: AbortSignal
    }) => await mapService.getSentinelPortService(payload, signal),
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Could not fetch Sentinel imagery for this port.'),
      )
    },
  })

  return {
    sentinelPortIsPending,
    sentinelPortMutation,
    sentinelPortMutationAsync,
    sentinelPortData,
    sentinelPortError,
    resetSentinelPort,
  }
}
