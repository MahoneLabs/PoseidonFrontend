import { authorizedRequest } from './axios'
import type {
  APISuccessResponse,
  CyberAssistPayload,
  CyberCheckResultData,
  CyberIncidentDto,
  CyberObservationPayload,
  CyberOpsEventPayload,
  CyberPreviewDto,
  CyberRevokeIncidentPayload,
  CyberSkillDto,
} from './types'

export class CyberService {
  static preview = '/skills/cyber/preview'
  static skills = '/skills/cyber'
  static assist = '/skills/cyber/assist'
  static runSkill = (name: string) => `/skills/cyber/${encodeURIComponent(name)}`
  static opsObservations = '/cyber/ops/observations'
  static opsEvents = '/cyber/ops/events'
  static opsIncidents = '/cyber/ops/incidents'
  static revokeIncident = (eventId: string) =>
    `/cyber/ops/incidents/${encodeURIComponent(eventId)}/revoke`

  async getPreviewService(signal?: AbortSignal) {
    try {
      return await authorizedRequest<undefined, APISuccessResponse<CyberPreviewDto>>(
        'GET',
        CyberService.preview,
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in getPreviewService:', error)
      throw error
    }
  }

  async listSkillsService(signal?: AbortSignal) {
    try {
      return await authorizedRequest<undefined, APISuccessResponse<CyberSkillDto[]>>(
        'GET',
        CyberService.skills,
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in listSkillsService:', error)
      throw error
    }
  }

  async assistService(payload: CyberAssistPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<CyberAssistPayload, APISuccessResponse<CyberCheckResultData>>(
        'POST',
        CyberService.assist,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in assistService:', error)
      throw error
    }
  }

  async runCheckService(
    skillName: string,
    confirmedPayload: Record<string, unknown> | FormData,
    signal?: AbortSignal,
  ) {
    try {
      return await authorizedRequest<
        Record<string, unknown> | FormData,
        APISuccessResponse<CyberCheckResultData>
      >('POST', CyberService.runSkill(skillName), confirmedPayload, signal)
    } catch (error: unknown) {
      console.error('Error in runCheckService:', error)
      throw error
    }
  }

  async createObservationService(payload: CyberObservationPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<CyberObservationPayload, APISuccessResponse<unknown>>(
        'POST',
        CyberService.opsObservations,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in createObservationService:', error)
      throw error
    }
  }

  async getObservationsService(signal?: AbortSignal) {
    try {
      return await authorizedRequest<undefined, APISuccessResponse<CyberObservationPayload[]>>(
        'GET',
        CyberService.opsObservations,
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in getObservationsService:', error)
      throw error
    }
  }

  async createOpsEventService(payload: CyberOpsEventPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<CyberOpsEventPayload, APISuccessResponse<unknown>>(
        'POST',
        CyberService.opsEvents,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in createOpsEventService:', error)
      throw error
    }
  }

  async getIncidentsService(signal?: AbortSignal) {
    try {
      return await authorizedRequest<undefined, APISuccessResponse<CyberIncidentDto[]>>(
        'GET',
        CyberService.opsIncidents,
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in getIncidentsService:', error)
      throw error
    }
  }

  async revokeIncidentService(
    eventId: string,
    payload: CyberRevokeIncidentPayload,
    signal?: AbortSignal,
  ) {
    try {
      return await authorizedRequest<CyberRevokeIncidentPayload, APISuccessResponse<unknown>>(
        'POST',
        CyberService.revokeIncident(eventId),
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in revokeIncidentService:', error)
      throw error
    }
  }
}
