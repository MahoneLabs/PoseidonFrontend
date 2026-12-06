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
