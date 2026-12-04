import { useMutation, useQueryClient } from '@tanstack/react-query'
import { MAP_QUERY_KEYS } from '../queries/map'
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
