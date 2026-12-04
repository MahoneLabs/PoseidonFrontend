import { useQuery } from '@tanstack/react-query'
import { mapService } from '../index'

export const MAP_QUERY_KEYS = {
  GET_MAP_ZONES: 'getMapZones',
  GET_MAP_PLACES: 'getMapPlaces',
} as const

export const UseGetMapZonesQuery = (enabled: boolean = true) => {
  const {
    data: mapZonesData,
    isLoading: mapZonesIsLoading,
    isFetching: mapZonesIsFetching,
    isError: mapZonesIsError,
    refetch: refetchMapZones,
  } = useQuery({
    queryKey: [MAP_QUERY_KEYS.GET_MAP_ZONES],
    queryFn: async ({ signal }) => await mapService.getMapZonesService(signal),
    enabled,
    staleTime: 1000 * 60 * 30,
    retry: 1,
  })

  return {
    mapZonesData,
    mapZonesIsLoading,
    mapZonesIsFetching,
    mapZonesIsError,
    refetchMapZones,
  }
}

export const UseGetMapPlacesQuery = (enabled: boolean = true) => {
  const {
    data: mapPlacesData,
    isLoading: mapPlacesIsLoading,
    isFetching: mapPlacesIsFetching,
    isError: mapPlacesIsError,
    refetch: refetchMapPlaces,
  } = useQuery({
    queryKey: [MAP_QUERY_KEYS.GET_MAP_PLACES],
    queryFn: async ({ signal }) => await mapService.getMapPlacesService(signal),
    enabled,
    staleTime: 1000 * 60 * 30,
    retry: 1,
  })

  return {
    mapPlacesData,
    mapPlacesIsLoading,
    mapPlacesIsFetching,
    mapPlacesIsError,
    refetchMapPlaces,
  }
}
