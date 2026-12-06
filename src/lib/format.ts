/**
 * Formatting helpers for maritime coordinates, UTC timestamps, and distances.
 * All times are explicitly UTC per Poseidon Copy Rules (§4.5).
 */

export function formatUtcTimestamp(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return `${iso} UTC`
  const yyyy = date.getUTCFullYear()
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(date.getUTCDate()).padStart(2, '0')
  const hh = String(date.getUTCHours()).padStart(2, '0')
  const min = String(date.getUTCMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} ${hh}:${min} UTC`
}

export function formatCoordinates(lon: number, lat: number): string {
  const latDir = lat >= 0 ? 'N' : 'S'
  const lonDir = lon >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(3)}°${latDir}, ${Math.abs(lon).toFixed(3)}°${lonDir}`
}

export function formatDurationHours(hours: number): string {
  if (hours < 1) {
    return `${Math.round(hours * 60)} min`
  }
  const rounded = Math.round(hours * 10) / 10
  return `${rounded} h`
}

export function formatNm(nm: number): string {
  return `${Math.round(nm)} NM`
}

/**
 * Replaces snake_case / underscore tokens from backend labels with clean readable English.
 */
export function cleanApiLabel(raw?: string | null): string {
  if (!raw) return ''
  return raw
    .replace(/\bais_gap\b/gi, 'AIS gap')
    .replace(/\binshore_fishing\b/gi, 'inshore fishing')
    .replace(/\bport_visit\b/gi, 'port visit')
    .replace(/\bdark_vessel\b/gi, 'dark vessel')
    .replace(/_/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

/**
 * Filters out redundant date-clamping notices ("You asked about ... our data covers ...").
 */
export function filterDisplayLimitations(limitations?: string[] | null): string[] {
  if (!limitations || limitations.length === 0) return []
  return limitations.filter(
    (item) => !/you asked about .* our data covers/i.test(item),
  )
}
