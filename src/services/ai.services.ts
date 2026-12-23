import { authorizedRequest, unauthorizedRequest } from './axios'
import {
  askAnswerDataSchema,
  briefingDataSchema,
  transcribeDataSchema,
  type AnswerEventsPageData,
  type APISuccessResponse,
  type AskAnswerData,
  type AskPayload,
  type BriefingData,
  type CreateBriefingPayload,
  type GeneralChatPayload,
  type GeneralChatResponseData,
  type TranscribeData,
  type VoiceSessionResponseData,
} from './types'

export class AiService {
  static ask = '/api/ask'
  static chat = '/api/v1/chat'
  static answerEvents = (answerId: string) => `/api/answers/${encodeURIComponent(answerId)}/events`
  static briefings = '/api/briefings'
  static transcribe = '/api/transcribe'
  static voiceSession = (domain: string) =>
    `/api/voice/session/${encodeURIComponent(domain)}`
  static voiceLivekit = (domain: string) =>
    `/api/voice/livekit/${encodeURIComponent(domain)}`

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

  async transcribeService(audioBlob: Blob, signal?: AbortSignal) {
    try {
      const res = await unauthorizedRequest<Blob, APISuccessResponse<TranscribeData>>(
        'POST',
        AiService.transcribe,
        audioBlob,
        signal,
      )
      if (res?.data) {
        const parsed = transcribeDataSchema.safeParse(res.data)
        if (parsed.success) {
          return { ...res, data: parsed.data as TranscribeData }
        }
      }
      return res
    } catch (error: unknown) {
      console.error('Error in transcribeService:', error)
      throw error
    }
  }

  async chatService(payload: GeneralChatPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<
        GeneralChatPayload,
        APISuccessResponse<GeneralChatResponseData>
      >('POST', AiService.chat, payload, signal)
    } catch (error: unknown) {
      console.error('Error in chatService:', error)
      throw error
    }
  }

  async createVoiceSessionService(
    domain: string,
    payload: Record<string, unknown> = {},
    signal?: AbortSignal,
  ) {
    try {
      return await authorizedRequest<
        Record<string, unknown>,
        APISuccessResponse<VoiceSessionResponseData>
      >('POST', AiService.voiceSession(domain), payload, signal)
    } catch (error: unknown) {
      console.error('Error in createVoiceSessionService:', error)
      throw error
    }
  }

  async createVoiceLivekitService(
    domain: string,
    payload: Record<string, unknown> = {},
    signal?: AbortSignal,
  ) {
    try {
      return await authorizedRequest<
        Record<string, unknown>,
        APISuccessResponse<VoiceSessionResponseData>
      >('POST', AiService.voiceLivekit(domain), payload, signal)
    } catch (error: unknown) {
      console.error('Error in createVoiceLivekitService:', error)
      throw error
    }
  }
}
