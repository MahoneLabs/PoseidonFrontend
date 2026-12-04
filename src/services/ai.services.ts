import { unauthorizedRequest } from './axios'
import {
  askAnswerDataSchema,
  briefingDataSchema,
  type AnswerEventsPageData,
  type APISuccessResponse,
  type AskAnswerData,
  type AskPayload,
  type BriefingData,
  type CreateBriefingPayload,
} from './types'

export class AiService {
  static ask = '/api/ask'
  static answerEvents = (answerId: string) => `/api/answers/${encodeURIComponent(answerId)}/events`
  static briefings = '/api/briefings'

  async askService(payload: AskPayload, signal?: AbortSignal) {
    try {
      const res = await unauthorizedRequest<AskPayload, APISuccessResponse<AskAnswerData>>(
        'POST',
        AiService.ask,
        payload,
        signal,
      )
      if (res?.data) {
        const parsed = askAnswerDataSchema.safeParse(res.data)
        if (parsed.success) {
          return { ...res, data: parsed.data as AskAnswerData }
        }
      }
      return res
    } catch (error: unknown) {
      console.error('Error in askService:', error)
      throw error
    }
  }

  async getAnswerEventsService(answerId: string, cursor?: string | null, signal?: AbortSignal) {
    try {
      const base = AiService.answerEvents(answerId)
      const url = cursor ? `${base}?cursor=${encodeURIComponent(cursor)}` : base
      return await unauthorizedRequest<null, APISuccessResponse<AnswerEventsPageData>>(
        'GET',
        url,
        null,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in getAnswerEventsService:', error)
      throw error
    }
  }

  async createBriefingService(payload: CreateBriefingPayload, signal?: AbortSignal) {
    try {
      const res = await unauthorizedRequest<
        CreateBriefingPayload,
        APISuccessResponse<BriefingData>
      >('POST', AiService.briefings, payload, signal)
      if (res?.data) {
        const parsed = briefingDataSchema.safeParse(res.data)
        if (parsed.success) {
          return { ...res, data: parsed.data as BriefingData }
        }
      }
      return res
    } catch (error: unknown) {
      console.error('Error in createBriefingService:', error)
      throw error
    }
  }
}
