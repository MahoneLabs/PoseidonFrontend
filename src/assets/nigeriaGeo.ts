/**
 * Bundled simplified Natural Earth-derived Nigerian coastline, indicative EEZ polygon,
 * 5 NM inshore zone strip, and key maritime locations (lon, lat in WGS84).
 * Zero remote tiles or network requests required.
 */

export interface MaritimePlace {
  id: string
  name: string
  lon: number
  lat: number
  role: string
  labelOffset?: [number, number]
}

// Bounding box for SVG projection (Nigerian Gulf of Guinea + EEZ)
export const NIGERIA_BOUNDS = {
  minLon: 1.8,
  maxLon: 9.6,
  minLat: 1.4,
  maxLat: 7.4,
} as const

/**
 * Project [lon, lat] into a 640x420 SVG viewBox.
 */
export function projectCoord(lon: number, lat: number, width = 640, height = 420): [number, number] {
  const x = ((lon - NIGERIA_BOUNDS.minLon) / (NIGERIA_BOUNDS.maxLon - NIGERIA_BOUNDS.minLon)) * width
  const y = ((NIGERIA_BOUNDS.maxLat - lat) / (NIGERIA_BOUNDS.maxLat - NIGERIA_BOUNDS.minLat)) * height
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]
}

export function coordsToPath(coords: [number, number][], close = false, width = 640, height = 420): string {
  const pts = coords.map(([lon, lat]) => projectCoord(lon, lat, width, height))
  const commands = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`)
  if (close) commands.push('Z')
  return commands.join(' ')
}

// Landmass polygon covering southern Nigeria & immediate neighbours (Natural Earth simplified)
export const NIGERIA_LAND_COORDS: [number, number][] = [
  [1.8, 7.4],
  [9.6, 7.4],
  [9.6, 4.4],
  [8.95, 4.55],
  [8.55, 4.78], // Bakassi / Cross River approach
  [8.32, 4.95], // Calabar estuary
  [8.25, 4.56],
  [7.98, 4.53], // Qua Iboe
  [7.55, 4.46],
  [7.16, 4.45], // Bonny
  [6.72, 4.35],
  [6.22, 4.28], // Brass / Niger Delta apex
  [5.85, 4.45],
  [5.52, 4.82],
  [5.22, 5.56], // Escravos
  [4.95, 5.95],
  [4.55, 6.26],
  [4.12, 6.42], // Lekki
  [3.62, 6.44],
  [3.38, 6.44], // Lagos / Apapa / Tin Can
  [2.78, 6.38], // Badagry / Benin border
  [2.42, 6.35],
  [1.8, 6.24],
]

// Indicative Nigerian EEZ boundary (Marine Regions simplified — indicative, not a legal boundary)
export const NIGERIA_EEZ_COORDS: [number, number][] = [
  [2.78, 6.38],
  [2.74, 4.95],
  [2.68, 3.25],
  [3.45, 2.32],
  [4.85, 1.88],
  [6.35, 1.82],
  [7.48, 2.25],
  [8.18, 3.15],
  [8.52, 4.02],
  [8.55, 4.78],
]

// 5 NM inshore zone strip hugging the Nigerian coastline (Sea Fisheries Regulations 1992)
export const NIGERIA_INSHORE_ZONE_COORDS: [number, number][] = [
  [2.78, 6.38],
  [3.38, 6.44],
  [4.12, 6.42],
  [4.55, 6.26],
  [4.95, 5.95],
  [5.22, 5.56],
  [5.52, 4.82],
  [5.85, 4.45],
  [6.22, 4.28],
  [6.72, 4.35],
  [7.16, 4.45],
  [7.55, 4.46],
  [7.98, 4.53],
  [8.32, 4.65],
  [8.52, 4.62],
  // Outer 5 NM edge (slightly exaggerated visually so it reads cleanly at national scale)
  [8.46, 4.42],
  [8.22, 4.40],
  [7.96, 4.33],
  [7.52, 4.26],
  [7.14, 4.25],
  [6.70, 4.15],
  [6.18, 4.06],
  [5.72, 4.28],
  [5.36, 4.70],
  [5.04, 5.48],
  [4.78, 5.84],
  [4.44, 6.10],
  [4.08, 6.24],
  [3.38, 6.26],
  [2.78, 6.20],
]

// All 9 named places specified in the prompt
export const NIGERIAN_PLACES: MaritimePlace[] = [
  { id: 'lagos', name: 'Lagos', lon: 3.39, lat: 6.45, role: 'Commercial maritime hub', labelOffset: [-6, -16] },
  { id: 'apapa', name: 'Apapa', lon: 3.36, lat: 6.44, role: 'Major container port', labelOffset: [-44, -4] },
  { id: 'tin-can', name: 'Tin Can', lon: 3.32, lat: 6.43, role: 'Island port complex', labelOffset: [-52, 16] },
  { id: 'lekki', name: 'Lekki', lon: 4.10, lat: 6.42, role: 'Deep sea port', labelOffset: [8, -14] },
  { id: 'escravos', name: 'Escravos', lon: 5.18, lat: 5.56, role: 'Offshore terminal & bar', labelOffset: [10, -8] },
  { id: 'bonny', name: 'Bonny', lon: 7.16, lat: 4.43, role: 'LNG & export fairway', labelOffset: [-14, 18] },
  { id: 'onne', name: 'Onne', lon: 7.15, lat: 4.72, role: 'Oil & gas free-zone port', labelOffset: [8, -10] },
  { id: 'qua-iboe', name: 'Qua Iboe', lon: 7.98, lat: 4.53, role: 'Offshore terminal', labelOffset: [-6, 18] },
  { id: 'calabar', name: 'Calabar', lon: 8.32, lat: 4.95, role: 'Eastern river port', labelOffset: [8, -10] },
]
