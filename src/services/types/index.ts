import { z } from 'zod'

// ── Generic API envelope ──────────────────────────────────────────────────────
export interface APISuccessResponse<T = unknown> {
  data: T
  message?: string
  status?: string
}

// ── Event & Vessel Types ──────────────────────────────────────────────────────
export type ApiEventType =
  | 'ais_gap'
  | 'loitering'
  | 'encounter'
  | 'inshore_fishing'
  | 'port_visit'
  | 'dark_vessel'

export interface EventRuleDto {
  id: string
  label: string
  threshold: string
  citation: string
}

export interface FlaggedEventDto {
  id: string
  type: ApiEventType | string
  vesselIds: string[]
  start: string
  end?: string | null
  position: [number | null, number | null]
  endPosition?: [number | null, number | null] | null
  durationHours?: number | null
  distanceFromShoreNm?: number | null
  rule: EventRuleDto
  sourceRef: string
}

export interface VesselDto {
  id: string
  name?: string | null
  mmsi?: string | null
  flag?: string | null
  type?: string | null
}

export interface SourceThresholdDto {
  ruleId: string
  label: string
  value: string
  citation: string
}

export interface AnswerSourcesDto {
  dataset: string
  period: {
    start: string
    end: string
  }
  licence: string
  credit: string
  thresholds: SourceThresholdDto[]
}

export interface ClarificationDto {
  question: string
  options: string[]
}

export interface AskToolDto {
  name: string
  label: string
  args: Record<string, unknown>
}

// ── POST /api/ask ─────────────────────────────────────────────────────────────
export interface AskPayload {
  question: string
  previousAnswerId?: string
}

export interface AskAnswerData {
  id: string
  question: string
  status: 'ok' | 'clarification' | 'empty' | 'error' | string
  tool?: AskToolDto | null
  summary: string
  speech?: string | null
  events: FlaggedEventDto[]
  vessels: VesselDto[]
  sources?: AnswerSourcesDto | null
  limitations: string[]
  rowCount: number
  runMs: number
  nextCursor?: string | null
  clarification?: ClarificationDto | null
  message?: string | null
}

// ── GET /api/answers/{answer_id}/events ───────────────────────────────────────
export interface AnswerEventsPageData {
  answerId?: string
  events: FlaggedEventDto[]
  vessels?: VesselDto[]
  nextCursor?: string | null
  rowCount?: number
}

// ── POST /api/briefings ───────────────────────────────────────────────────────
export interface CreateBriefingPayload {
  answerId: string
}

export interface BriefingSentenceDto {
  text: string
  kind: 'fact' | 'observation' | string
  rowIds: string[]
}

export interface BriefingSectionDto {
  heading: string
  sentences: BriefingSentenceDto[]
}

export interface BriefingSourceDto {
  id: string
  label: string
  licence: string
  credit: string
}

export interface BriefingData {
  id: string
  title: string
  generatedAt: string
  sections: BriefingSectionDto[]
  sources: BriefingSourceDto[]
  limitations: string[]
  generatedBy?: string
}

// ── POST /api/transcribe ──────────────────────────────────────────────────────
export type VoiceCommandAction =
  | 'zoom_to'
  | 'zoom_in'
  | 'zoom_out'
  | 'show_map'
  | 'show_results'
  | 'show_sources'
  | 'make_briefing'
  | 'load_more'
  | 'read_summary'
  | 'stop'
  | 'new_chat'
  | 'help'

export interface VoiceCommandDto {
  action: VoiceCommandAction | string
  placeId?: string | null
  placeKind?: 'place' | 'zone' | string | null
  placeName?: string | null
}

export interface TranscribeData {
  text: string
  command?: VoiceCommandDto | null
}

export const transcribeDataSchema = z.object({
  text: z.string().default(''),
  command: z
    .object({
      action: z.string(),
      placeId: z.string().nullable().optional(),
      placeKind: z.string().nullable().optional(),
      placeName: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
})

// ── GET /api/map/zones & GET /api/map/places ──────────────────────────────────
export interface GeoJsonFeatureDto {
  type: 'Feature'
  id?: string | number
  properties: Record<string, unknown>
  geometry: {
    type: string
    coordinates: unknown
  }
}

export interface MapZonesData {
  type: 'FeatureCollection'
  features: GeoJsonFeatureDto[]
}

export interface MapPlaceDto {
  id: string
  name: string
  role?: string
  category?: string
  position?: [number, number]
  lon?: number
  lat?: number
}

export interface MapPlaceFeatureDto {
  type: 'Feature'
  id?: string
  geometry: {
    type: 'Point'
    coordinates: [number, number]
  }
  properties: {
    id?: string
    name: string
    kind?: string
    nearRadiusKm?: number
  }
}

export type MapPlacesData =
  | { type: 'FeatureCollection'; features: MapPlaceFeatureDto[] }
  | MapPlaceDto[]
  | { places: MapPlaceDto[] }

// ── Zod Runtime Validation Schemas ────────────────────────────────────────────
const coordPairSchema = z.tuple([z.number().nullable(), z.number().nullable()])

export const flaggedEventSchema = z.object({
  id: z.string(),
  type: z.string(),
  vesselIds: z.array(z.string()).default([]),
  start: z.string(),
  end: z.string().nullable().optional(),
  position: coordPairSchema,
  endPosition: coordPairSchema.nullable().optional(),
  durationHours: z.number().nullable().optional(),
  distanceFromShoreNm: z.number().nullable().optional(),
  rule: z.object({
    id: z.string(),
    label: z.string(),
    threshold: z.string(),
    citation: z.string(),
  }),
  sourceRef: z.string(),
})

export const askAnswerDataSchema = z.object({
  id: z.string(),
  question: z.string(),
  status: z.string(),
  tool: z
    .object({
      name: z.string(),
      label: z.string(),
      args: z.record(z.string(), z.unknown()).default({}),
    })
    .nullable()
    .optional(),
  summary: z.string().default(''),
  speech: z.string().nullable().optional(),
  events: z.array(flaggedEventSchema).default([]),
  vessels: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().nullable().optional(),
        mmsi: z.string().nullable().optional(),
        flag: z.string().nullable().optional(),
        type: z.string().nullable().optional(),
      }),
    )
    .default([]),
  sources: z
    .object({
      dataset: z.string(),
      period: z.object({ start: z.string(), end: z.string() }),
      licence: z.string(),
      credit: z.string(),
      thresholds: z
        .array(
          z.object({
            ruleId: z.string(),
            label: z.string(),
            value: z.string(),
            citation: z.string(),
          }),
        )
        .default([]),
    })
    .nullable()
    .optional(),
  limitations: z.array(z.string()).default([]),
  rowCount: z.number().default(0),
  runMs: z.number().default(0),
  nextCursor: z.string().nullable().optional(),
  clarification: z
    .object({
      question: z.string(),
      options: z.array(z.string()),
    })
    .nullable()
    .optional(),
  message: z.string().nullable().optional(),
})

export const briefingDataSchema = z.object({
  id: z.string(),
  title: z.string(),
  generatedAt: z.string(),
  sections: z
    .array(
      z.object({
        heading: z.string(),
        sentences: z.array(
          z.object({
            text: z.string(),
            kind: z.string(),
            rowIds: z.array(z.string()).default([]),
          }),
        ),
      }),
    )
    .default([]),
  sources: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        licence: z.string(),
        credit: z.string(),
      }),
    )
    .default([]),
  limitations: z.array(z.string()).default([]),
  generatedBy: z.string().optional(),
})

// ── Auth (/api/v1/auth/*) ─────────────────────────────────────────────────────
export interface RegisterPayload {
  full_name: string
  email: string
  password: string
}

export interface EmailVerifyPayload {
  token: string
  password: string
}

export interface ResetPasswordPayload {
  token: string
  password: string
}

export interface EmailResendPayload {
  email: string
}

export interface ForgotPasswordPayload {
  email: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface ChangePasswordPayload {
  current_password: string
  new_password: string
}

export interface AuthUserDto {
  id: string
  full_name: string
  email: string
  email_verified?: boolean
  plan?: string
  provider?: 'google' | 'apple' | 'email'
  tour_completed?: boolean
  entitlements?: {
    general?: boolean
    marine?: boolean
    cyberPreview?: boolean
    airspace?: boolean
  }
}

export interface AuthSessionItemDto {
  id: string
  created_at?: string
  expires_at?: string
  user_agent?: string | null
  ip_address?: string | null
  current?: boolean
}

export interface GoogleLoginStartData {
  authorization_url?: string
  url?: string
}

export interface WaitlistPayload {
  plan: string
}

export interface WaitlistResponseData {
  plan: string
  saved: boolean
  alreadyJoined?: boolean
}

export interface TourCompletionPayload {
  completed: boolean
  selectedDomain?: string
}

// ── General Ask Poseidon & Intelligent Routing (POST /api/v1/chat) ─────────────
export type RoutedDomain = 'general' | 'marine' | 'cyber' | 'airspace'

export interface GeneralChatPayload {
  message: string
  conversationId?: string
  previousAnswerId?: string
}

export interface GeneralChatCitationDto {
  id: string
  label: string
  source: string
  timestampUtc?: string
}

export interface GeneralChatProgressDto {
  step: string
  label: string
  status: 'running' | 'done' | 'error' | string
}

export interface GeneralChatResponseData {
  id: string
  conversationId: string
  routedDomain: RoutedDomain
  routingReason?: string
  accessStatus?: 'allowed' | 'restricted' | 'locked' | string
  summary: string
  citations?: GeneralChatCitationDto[]
  limitations?: string[]
  progress?: GeneralChatProgressDto[]
  suggestedAction?: {
    label: string
    domain: RoutedDomain
    path: string
  } | null
  createdAt?: string
  model?: string
}

// ── Poseidon Cyber (/skills/cyber*) ───────────────────────────────────────────
export type CyberWorkflowId =
  | 'website-vulnerability'
  | 'breach-exposure'
  | 'website-compromise'
  | 'scam-fraud'
  | 'recovery'

export interface CyberSkillFieldDto {
  name: string
  label: string
  type: 'url' | 'email' | 'text' | 'textarea' | 'file' | 'boolean' | string
  required?: boolean
  placeholder?: string
  helperText?: string
}

export interface CyberSkillDto {
  name: string
  workflowId?: CyberWorkflowId | string
  title: string
  description: string
  requiresConfirmation?: boolean
  fields: CyberSkillFieldDto[]
}

export interface CyberPreviewDto {
  enabled: boolean
  message?: string
  workflows?: CyberSkillDto[]
}

export interface CyberFindingDto {
  id: string
  title: string
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical' | 'unknown' | string
  status: 'finding' | 'no_finding' | 'not_tested' | 'not_observable' | string
  evidence: string
  confidence?: string
  remediation?: string
}

export interface CyberTimelineItemDto {
  timestampUtc: string
  event: string
  source?: string
}

export interface CyberCheckResultData {
  id: string
  skillName: string
  status: 'completed' | 'partial' | 'unavailable' | 'failed' | string
  targetSummary: string
  checksPerformed: string[]
  findings: CyberFindingDto[]
  riskIndicator?: {
    label: string
    explanation: string
  } | null
  extractedIdentifiers?: {
    urls?: string[]
    emails?: string[]
    phones?: string[]
  } | null
  timeline?: CyberTimelineItemDto[]
  source: string
  timestampUtc: string
  limitations: string[]
  nextSteps: string[]
}

export type CyberAssistPayload = Record<string, unknown>

export interface CyberObservationPayload {
  id: string
  at: number
  login: boolean
  automated_signal: boolean
  new_device: boolean
  session_changed: boolean
  unusual_location: boolean
  failures: number
  challenged: boolean
}

export interface CyberOpsEventPayload {
  id: string
  subject: string
  at: number
  kind: string
  action: string
}

export interface CyberIncidentDto {
  event_id: string
  subject?: string
  kind?: string
  severity?: string
  status?: string
  created_at?: string
  summary?: string
}

export interface CyberRevokeIncidentPayload {
  confirm: 'REVOKE_SESSIONS'
  subject: string
}

// ── Shared Conversational Voice (/api/voice/*) ────────────────────────────────
export interface VoiceSessionResponseData {
  sessionId?: string
  domain: string
  status?: string
  token?: string
  url?: string
  room?: string
}

// ── Marine Satellite Imagery (/api/map/sentinel*) ─────────────────────────────
export interface MapSentinelPayload {
  weather: boolean
  west: number
  south: number
  east: number
  north: number
}

export interface MapSentinelPortPayload {
  port: string
  weather: string
}

export interface SentinelSceneDto {
  id?: string
  sensor?: string
  collection?: string
  capturedAtUtc?: string
  cloudCoverPct?: number | null
  resolutionMeters?: number | null
  licence?: string
  credit?: string
  previewUrl?: string | null
  bbox?: [number, number, number, number]
}

export interface MapSentinelResponseData {
  scenes?: SentinelSceneDto[]
  weather?: unknown
  message?: string
}
