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
    label: 'AIS gap',
    colour: '#F59E0B',
    cssVar: 'var(--event-ais-gap)',
    shapeName: 'Hollow circle',
    geometryLabel: 'Dashed line from last position to reappearance',
    ruleSummary: 'AIS off for 12 h or more, starting 50 NM or more offshore',
    citation: 'Global Fishing Watch caveat',
  },
  loitering: {
    id: 'loitering',
    label: 'Loitering',
    colour: '#8B5CF6',
    cssVar: 'var(--event-loitering)',
    shapeName: 'Diamond',
    geometryLabel: 'Point',
    ruleSummary: 'Speed under 2 kn, 20 NM or more from shore',
    citation: 'Global Fishing Watch caveat',
  },
  encounter: {
    id: 'encounter',
    label: 'Encounter',
    colour: '#0EA5A4',
    cssVar: 'var(--event-encounter)',
    shapeName: 'Two linked dots',
    geometryLabel: 'Point, line to second vessel',
    ruleSummary: 'Two vessels within 500 m for 2 h or more',
    citation: 'Global Fishing Watch caveat',
  },
  inshore_fishing: {
    id: 'inshore_fishing',
    label: 'Inshore-zone fishing',
    colour: '#E5484D',
    cssVar: 'var(--event-inshore-fishing)',
    shapeName: 'Triangle',
    geometryLabel: 'Point inside 5 NM zone',
    ruleSummary: 'Trawling inside 5 NM of the Nigerian coast',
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
