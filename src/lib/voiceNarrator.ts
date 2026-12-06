import { EVENT_STYLES, type EventType } from './eventStyles'
import {
  cleanApiLabel,
  filterDisplayLimitations,
  formatDurationHours,
  formatNm,
  formatUtcTimestamp,
} from './format'
import type {
  AskAnswerData,
  BriefingData,
  FlaggedEventDto,
  VesselDto,
} from '../services/types'

const KNOWN_TYPES = new Set<EventType>([
  'ais_gap',
  'loitering',
  'encounter',
  'inshore_fishing',
  'port_visit',
  'dark_vessel',
])

function getEventLabel(rawType: string): string {
  const norm: EventType = KNOWN_TYPES.has(rawType as EventType)
    ? (rawType as EventType)
    : 'ais_gap'
  return EVENT_STYLES[norm].label
}

function getVesselDisplayName(vessel: VesselDto | undefined, fallbackId?: string): string {
  if (vessel?.name) return vessel.name
  if (vessel?.mmsi) return `vessel with MMSI ${vessel.mmsi}`
  if (fallbackId) return `vessel ${fallbackId.slice(0, 8)}`
  return 'an unidentified vessel'
}

function haversineNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * 3440.065 * Math.asin(Math.sqrt(a))
}

/**
 * Narrates a single vessel event in plain, neutral maritime language.
 */
export function buildSelectedVesselSpeech(
  event: FlaggedEventDto,
  vessel?: VesselDto,
): string {
  const parts: string[] = []
  const name = getVesselDisplayName(vessel, event.vesselIds?.[0])
  const label = getEventLabel(event.type).toLowerCase()

  const details: string[] = []
  if (vessel?.flag) details.push(`flagged ${vessel.flag}`)
  if (vessel?.type) details.push(`a ${vessel.type}`)
  const identitySuffix = details.length > 0 ? `, ${details.join(', ')}` : ''

  parts.push(`Selected vessel: ${name}${identitySuffix}, flagged for review for ${label}.`)

  const timing: string[] = []
  if (event.start) timing.push(`It started on ${formatUtcTimestamp(event.start)}`)
  if (typeof event.durationHours === 'number') {
    timing.push(`and lasted ${formatDurationHours(event.durationHours)}`)
  }
  if (typeof event.distanceFromShoreNm === 'number') {
    timing.push(`at ${formatNm(event.distanceFromShoreNm)} from the Nigerian coast`)
  }
  if (timing.length > 0) parts.push(`${timing.join(' ')}.`)

  const [lon1, lat1] = event.position ?? []
  const [lon2, lat2] = event.endPosition ?? []
  if (
    event.type === 'ais_gap' &&
    typeof lon1 === 'number' &&
    typeof lat1 === 'number' &&
    typeof lon2 === 'number' &&
    typeof lat2 === 'number'
  ) {
    const gapNm = haversineNm(lat1, lon1, lat2, lon2)
    parts.push(
      `The tracker went off near ${lat1.toFixed(2)} degrees north, ${lon1.toFixed(2)} degrees east, and reappeared ${gapNm.toFixed(1)} nautical miles away.`,
    )
  } else if (typeof lon1 === 'number' && typeof lat1 === 'number') {
    parts.push(
      `Recorded position is ${lat1.toFixed(2)} degrees north, ${lon1.toFixed(2)} degrees east.`,
    )
  }

  if (event.rule?.label) {
    parts.push(
      `This matched the rule ${event.rule.label}: ${event.rule.threshold}, citing ${event.rule.citation}.`,
    )
  }

  return parts.join(' ')
}

/**
 * Explains what is currently visible on the Nigerian Waters Map + the selected ship.
 */
export function buildMapSpeech(
  answer: AskAnswerData,
  selectedEventId?: string | null,
): string {
  const events = answer.events ?? []
  const vessels = answer.vessels ?? []
  const vesselById = new Map(vessels.map((v) => [v.id, v]))

  if (events.length === 0) {
    return 'The map shows Nigerian waters, including the 5 nautical mile coastal zone and the indicative Exclusive Economic Zone, with no flagged vessel events for this query.'
  }

  const parts: string[] = [
    `On the Nigerian waters map, ${events.length} flagged events involving ${vessels.length || 'multiple'} vessels are plotted across the indicative Exclusive Economic Zone and the 5 nautical mile coastal zone.`,
  ]

  const hasAisGaps = events.some((e) => e.type === 'ais_gap')
  if (hasAisGaps) {
    parts.push(
      'Amber ship markers show where vessel trackers switched off, with dashed arrows pointing to where they reappeared.',
    )
  }

  const selected =
    events.find((e) => e.id === selectedEventId) ?? events[0]
  if (selected) {
    const vessel = selected.vesselIds?.[0] ? vesselById.get(selected.vesselIds[0]) : undefined
    parts.push(buildSelectedVesselSpeech(selected, vessel))
  }

  return parts.join(' ')
}

/**
 * Explains the Results table breakdown and reads the top flagged vessels.
 */
export function buildResultsSpeech(answer: AskAnswerData): string {
  const events = answer.events ?? []
  const vessels = answer.vessels ?? []
  const vesselById = new Map(vessels.map((v) => [v.id, v]))

  if (events.length === 0) {
    return 'There are no vessel event rows in the results table for this question.'
  }

  const counts = new Map<string, number>()
  for (const ev of events) {
    const label = getEventLabel(ev.type)
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }

  const breakdown = Array.from(counts.entries())
    .map(([label, count]) => `${count} ${label.toLowerCase()}`)
    .join(', ')

  const parts: string[] = [
    `Results breakdown: ${answer.rowCount ?? events.length} total rows flagged for review, including ${breakdown}.`,
  ]

  const topEvents = events.slice(0, 4)
  parts.push(`Here are the first ${topEvents.length} records:`)

  topEvents.forEach((ev, idx) => {
    const vessel = ev.vesselIds?.[0] ? vesselById.get(ev.vesselIds[0]) : undefined
    const name = getVesselDisplayName(vessel, ev.vesselIds?.[0])
    const dur =
      typeof ev.durationHours === 'number' ? formatDurationHours(ev.durationHours) : 'unknown duration'
    const dist =
      typeof ev.distanceFromShoreNm === 'number'
        ? `${formatNm(ev.distanceFromShoreNm)} offshore`
        : 'offshore'
    parts.push(
      `Number ${idx + 1}: ${name}, ${getEventLabel(ev.type).toLowerCase()}, ${dur}, ${dist}.`,
    )
  })

  if (events.length > topEvents.length) {
    parts.push(
      `There are ${events.length - topEvents.length} more rows available in the results table.`,
    )
  }

  return parts.join(' ')
}

/**
 * Explains the Sources, dataset, published rules, citations, and limitations.
 */
export function buildSourcesSpeech(answer: AskAnswerData): string {
  const parts: string[] = []
  const sources = answer.sources

  if (sources) {
    parts.push(
      `Data source: ${sources.dataset}, licensed under ${sources.licence}. ${sources.credit}.`,
    )
    if (sources.period?.start && sources.period?.end) {
      parts.push(
        `The query covers the period from ${sources.period.start} to ${sources.period.end} UTC.`,
      )
    }
    if (sources.thresholds && sources.thresholds.length > 0) {
      parts.push(`Published rules applied:`)
      for (const rule of sources.thresholds) {
        parts.push(`${rule.label}, threshold ${rule.value}, citing ${rule.citation}.`)
      }
    }
  } else {
    parts.push('No source metadata was returned for this answer.')
  }

  const limitations = filterDisplayLimitations(answer.limitations)
  if (limitations.length > 0) {
    parts.push(`Important note: ${limitations.map(cleanApiLabel).join(' ')}`)
  }

  return parts.join(' ')
}

/**
 * Full spoken walkthrough explaining everything on screen:
 * Summary -> Map & Selected Vessel -> Results -> Sources, Rules & Limitations.
 */
export function buildFullExplanationSpeech(
  answer: AskAnswerData,
  selectedEventId?: string | null,
): string {
  const parts: string[] = []

  const intro = answer.speech || answer.summary || answer.message
  if (intro) {
    parts.push(intro)
  }

  if ((answer.events ?? []).length > 0) {
    parts.push(buildMapSpeech(answer, selectedEventId))
    parts.push(buildResultsSpeech(answer))
  }

  if (answer.sources || (answer.limitations ?? []).length > 0) {
    parts.push(buildSourcesSpeech(answer))
  }

  return parts.join(' ')
}

/**
 * Reads an entire generated briefing modal aloud.
 */
export function buildBriefingSpeech(briefing: BriefingData): string {
  const parts: string[] = [
    `${briefing.title}. Generated ${formatUtcTimestamp(briefing.generatedAt)}.`,
  ]

  for (const section of briefing.sections) {
    parts.push(`${section.heading}.`)
    for (const s of section.sentences) {
      if (s.kind === 'fact' && s.rowIds.length === 0) continue
      parts.push(s.text)
    }
  }

  const briefingLimitations = filterDisplayLimitations(briefing.limitations)
  if (briefingLimitations.length > 0) {
    parts.push(`Important notes: ${briefingLimitations.map(cleanApiLabel).join(' ')}`)
  }

  return parts.join(' ')
}
