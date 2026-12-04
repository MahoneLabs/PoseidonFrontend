import { unauthorizedRequest } from './axios'
import type { APISuccessResponse, MapPlacesData, MapZonesData } from './types'

export class MapService {
  static zones = '/api/map/zones'
  static places = '/api/map/places'

  async getMapZonesService(signal?: AbortSignal) {
    try {
      return await unauthorizedRequest<null, APISuccessResponse<MapZonesData>>(
        'GET',
        MapService.zones,
        null,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in getMapZonesService:', error)
      throw error
    }
  }

  async getMapPlacesService(signal?: AbortSignal) {
    try {
      return await unauthorizedRequest<null, APISuccessResponse<MapPlacesData>>(
        'GET',
        MapService.places,
        null,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in getMapPlacesService:', error)
      throw error
    }
  }
}
