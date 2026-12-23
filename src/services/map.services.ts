import { unauthorizedRequest } from './axios'
import type {
  APISuccessResponse,
  MapPlacesData,
  MapSentinelPayload,
  MapSentinelPortPayload,
  MapSentinelResponseData,
  MapZonesData,
} from './types'

export class MapService {
  static zones = '/api/map/zones'
  static places = '/api/map/places'
  static sentinel = '/api/map/sentinel'
  static sentinelPort = '/api/map/sentinel/port'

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

  async getSentinelService(payload: MapSentinelPayload, signal?: AbortSignal) {
    try {
      return await unauthorizedRequest<
        MapSentinelPayload,
        APISuccessResponse<MapSentinelResponseData>
      >('POST', MapService.sentinel, payload, signal)
    } catch (error: unknown) {
      console.error('Error in getSentinelService:', error)
      throw error
    }
  }

  async getSentinelPortService(payload: MapSentinelPortPayload, signal?: AbortSignal) {
    try {
      return await unauthorizedRequest<
        MapSentinelPortPayload,
        APISuccessResponse<MapSentinelResponseData>
      >('POST', MapService.sentinelPort, payload, signal)
    } catch (error: unknown) {
      console.error('Error in getSentinelPortService:', error)
      throw error
    }
  }
}
