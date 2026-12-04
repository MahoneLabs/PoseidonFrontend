export type EventType =
  | 'ais_gap'
  | 'loitering'
  | 'encounter'
  | 'inshore_fishing'
  | 'port_visit'
  | 'dark_vessel'

export interface EventStyleSpec {
  id: EventType
  label: string
  colour: string
  cssVar: string
  shapeName: string
  geometryLabel: string
  ruleSummary: string
  citation: string
}

/**
 * Authorized event symbology map (Poseidon Frontend Technical Blueprint §4.3).
 * Every event type pairs a colour with a distinct shape so nothing relies on colour alone.
 */
export const EVENT_STYLES: Record<EventType, EventStyleSpec> = {
  ais_gap: {
    id: 'ais_gap',
    label: 'Tracker switched off',
    colour: '#F59E0B',
    cssVar: 'var(--event-ais-gap)',
    shapeName: 'Hollow circle',
    geometryLabel: 'Dashed line from last seen spot to reappearance',
    ruleSummary: 'Ship tracker turned off for 12+ hours, at least 50 nautical miles offshore',
    citation: 'Global Fishing Watch standard',
  },
  loitering: {
    id: 'loitering',
    label: 'Stopping offshore',
    colour: '#8B5CF6',
    cssVar: 'var(--event-loitering)',
    shapeName: 'Diamond',
    geometryLabel: 'Point',
    ruleSummary: 'Drifting slower than 2 knots for hours, 20+ nautical miles from shore',
    citation: 'Global Fishing Watch standard',
  },
  encounter: {
    id: 'encounter',
    label: 'Ships meeting at sea',
    colour: '#0EA5A4',
    cssVar: 'var(--event-encounter)',
    shapeName: 'Two linked dots',
    geometryLabel: 'Two vessels linked together',
    ruleSummary: 'Two ships staying within 500 metres of each other for 2+ hours',
    citation: 'Global Fishing Watch standard',
  },
  inshore_fishing: {
    id: 'inshore_fishing',
    label: 'Fishing near the coast',
    colour: '#E5484D',
    cssVar: 'var(--event-inshore-fishing)',
    shapeName: 'Triangle',
    geometryLabel: 'Point inside 5 NM coastal zone',
    ruleSummary: 'Industrial trawlers fishing within 5 nautical miles of the Nigerian coast',
    citation: 'Sea Fisheries Regulations 1992',
  },
  port_visit: {
    id: 'port_visit',
    label: 'Port visit',
    colour: '#2563EB',
    cssVar: 'var(--event-port-visit)',
    shapeName: 'Square',
    geometryLabel: 'Point',
    ruleSummary: 'Extended stop within an anchor or port polygon',
    citation: 'Global Fishing Watch caveat',
  },
  dark_vessel: {
    id: 'dark_vessel',
    label: 'Dark vessel',
    colour: '#475569',
    cssVar: 'var(--event-dark-vessel)',
    shapeName: 'Cross',
    geometryLabel: 'Point (SAR detection without AIS)',
    ruleSummary: 'Satellite radar detection with no matching AIS broadcast',
    citation: 'Global Fishing Watch caveat',
  },
}

export const PRIMARY_DETECTION_TYPES: EventType[] = [
  'ais_gap',
  'loitering',
  'encounter',
  'inshore_fishing',
]
