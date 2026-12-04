import { useMemo } from 'react'
import { Icon } from '@iconify/react'
import {
  NIGERIA_EEZ_COORDS,
  NIGERIA_INSHORE_ZONE_COORDS,
  NIGERIA_LAND_COORDS,
  NIGERIAN_PLACES,
  coordsToPath,
  projectCoord,
} from '../assets/nigeriaGeo'
import { EVENT_STYLES, type EventType } from '../lib/eventStyles'
import { EventMarkerIcon } from '../components/EventMarkerIcon'
import { ForReviewChip } from '../components/ForReviewChip'
import { ICONS } from '../lib/icons'
import { formatDurationHours, formatNm, formatUtcTimestamp } from '../lib/format'
import type { FlaggedEventDto, VesselDto } from '../services/types'
import { UseGetMapPlacesQuery, UseGetMapZonesQuery } from '../services/queries/map'
import { UseRefreshMapLayersMutation } from '../services/mutations/map'
import { useWorkspaceStore } from '../state/useWorkspaceStore'

interface WorkspaceMapProps {
  events: FlaggedEventDto[]
  vessels: VesselDto[]
}

const KNOWN_EVENT_TYPES = new Set<EventType>([
  'ais_gap',
  'loitering',
  'encounter',
  'inshore_fishing',
  'port_visit',
  'dark_vessel',
])

function normalizeEventType(raw: string): EventType {
  return KNOWN_EVENT_TYPES.has(raw as EventType) ? (raw as EventType) : 'ais_gap'
}

export function WorkspaceMap({ events, vessels }: WorkspaceMapProps) {
  const selectedEventId = useWorkspaceStore((s) => s.selectedEventId)
  const setSelectedEventId = useWorkspaceStore((s) => s.setSelectedEventId)
  const eventTypeFilter = useWorkspaceStore((s) => s.eventTypeFilter)

  // Live map layers from GET /api/map/zones & GET /api/map/places (falls back gracefully to bundled GeoJSON)
  const { mapZonesData } = UseGetMapZonesQuery(true)
  const { mapPlacesData } = UseGetMapPlacesQuery(true)
  const { refreshMapLayersMutation, refreshMapLayersIsPending } = UseRefreshMapLayersMutation()

  const landPath = useMemo(() => coordsToPath(NIGERIA_LAND_COORDS, true, 640, 340), [])
  const eezPath = useMemo(() => coordsToPath(NIGERIA_EEZ_COORDS, false, 640, 340), [])
  const inshorePath = useMemo(() => coordsToPath(NIGERIA_INSHORE_ZONE_COORDS, true, 640, 340), [])

  const vesselById = useMemo(() => {
    const map = new Map<string, VesselDto>()
    for (const v of vessels) map.set(v.id, v)
    return map
  }, [vessels])

  const visibleEvents = useMemo(
    () =>
      eventTypeFilter === 'all'
        ? events
        : events.filter((e) => e.type === eventTypeFilter),
    [events, eventTypeFilter],
  )

  const places = useMemo(() => {
    const raw = mapPlacesData?.data
    const list = Array.isArray(raw) ? raw : raw?.places
    if (list && list.length > 0) {
      return list
        .map((p) => {
          const lon = p.position?.[0] ?? p.lon
          const lat = p.position?.[1] ?? p.lat
          if (typeof lon !== 'number' || typeof lat !== 'number') return null
          return { id: p.id, name: p.name, lon, lat }
        })
        .filter((x): x is { id: string; name: string; lon: number; lat: number } => Boolean(x))
    }
    return NIGERIAN_PLACES.map((p) => ({ id: p.id, name: p.name, lon: p.lon, lat: p.lat }))
  }, [mapPlacesData])

  const selectedEvent =
    visibleEvents.find((e) => e.id === selectedEventId) ?? visibleEvents[0] ?? null
  const selectedVessel = selectedEvent?.vesselIds?.[0]
    ? vesselById.get(selectedEvent.vesselIds[0])
    : undefined

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <div className="relative overflow-hidden rounded-[12px] border border-[var(--blue-200)] bg-[var(--map-ocean)]">
          <div className="flex items-center justify-between border-b border-[var(--blue-200)] bg-[var(--white)] px-3 py-2 text-[12px]">
            <span className="font-bold text-[var(--navy-900)]">
              Nigerian Waters Chart ({visibleEvents.length} flagged)
            </span>
            <div className="flex items-center gap-2">
              {mapZonesData?.data?.features && (
                <span className="rounded-full bg-[var(--blue-100)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--navy-700)]">
                  Live zones ({mapZonesData.data.features.length})
                </span>
              )}
              <button
                type="button"
                onClick={() => refreshMapLayersMutation()}
                disabled={refreshMapLayersIsPending}
                className="cursor-pointer rounded-md border border-[var(--blue-200)] bg-[var(--blue-50)] px-2 py-1 text-[11px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)] disabled:opacity-50"
              >
                {refreshMapLayersIsPending ? 'Refreshing…' : 'Refresh layers'}
              </button>
            </div>
          </div>

          <svg
            viewBox="0 0 640 340"
            className="h-[260px] w-full sm:h-[320px]"
            role="img"
            aria-label="Nigerian waters interactive chart showing flagged vessel events"
          >
            {/* Landmass */}
            <path
              d={landPath}
              fill="var(--map-land)"
              stroke="var(--map-coastline)"
              strokeWidth="1.6"
            />
            {/* 5 NM inshore zone */}
            <path
              d={inshorePath}
              fill="var(--zone-inshore-fill)"
              stroke="var(--zone-inshore)"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            {/* Indicative EEZ boundary */}
            <path
              d={eezPath}
              fill="none"
              stroke="var(--navy-700)"
              strokeWidth="1.8"
              strokeDasharray="6 4"
            />

            {/* Named coastal ports */}
            {places.map((place) => {
              const [px, py] = projectCoord(place.lon, place.lat, 640, 340)
              return (
                <g key={place.id}>
                  <circle cx={px} cy={py} r="2.6" fill="var(--navy-700)" />
                  <text
                    x={px + 5}
                    y={py - 4}
                    fontSize="9.5"
                    fontWeight="600"
                    fill="var(--ink-600)"
                  >
                    {place.name}
                  </text>
                </g>
              )
            })}

            {/* Flagged events */}
            {visibleEvents.map((ev) => {
              const lon = ev.position?.[0]
              const lat = ev.position?.[1]
              if (typeof lon !== 'number' || typeof lat !== 'number') return null
              const [cx, cy] = projectCoord(lon, lat, 640, 340)
              const type = normalizeEventType(ev.type)
              const color = EVENT_STYLES[type].cssVar
              const isSelected = selectedEvent?.id === ev.id

              const endLon = ev.endPosition?.[0]
              const endLat = ev.endPosition?.[1]

              return (
                <g
                  key={ev.id}
                  onClick={() => setSelectedEventId(ev.id)}
                  className="cursor-pointer"
                >
                  {type === 'ais_gap' &&
                    typeof endLon === 'number' &&
                    typeof endLat === 'number' && (
                      <line
                        x1={cx}
                        y1={cy}
                        x2={projectCoord(endLon, endLat, 640, 340)[0]}
                        y2={projectCoord(endLon, endLat, 640, 340)[1]}
                        stroke={color}
                        strokeWidth="2"
                        strokeDasharray="4 3"
                        className="animate-dash-march"
                      />
                    )}

                  {isSelected && (
                    <>
                      <circle cx={cx} cy={cy} r="13" fill="var(--blue-500-ring)" />
                      <circle
                        cx={cx}
                        cy={cy}
                        r="9"
                        fill="none"
                        stroke="var(--white)"
                        strokeWidth="2"
                      />
                    </>
                  )}

                  {type === 'ais_gap' && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r="5.5"
                      fill="var(--white)"
                      stroke={color}
                      strokeWidth="2.5"
                    />
                  )}
                  {type === 'loitering' && (
                    <polygon
                      points={`${cx},${cy - 6} ${cx + 6},${cy} ${cx},${cy + 6} ${cx - 6},${cy}`}
                      fill={color}
                    />
                  )}
                  {type === 'encounter' && (
                    <>
                      <line x1={cx - 5} y1={cy} x2={cx + 5} y2={cy} stroke={color} strokeWidth="2" />
                      <circle cx={cx - 5} cy={cy} r="3.5" fill={color} />
                      <circle cx={cx + 5} cy={cy} r="3.5" fill={color} />
                    </>
                  )}
                  {type === 'inshore_fishing' && (
                    <polygon
                      points={`${cx},${cy - 6} ${cx + 6},${cy + 5} ${cx - 6},${cy + 5}`}
                      fill={color}
                    />
                  )}
                  {type === 'port_visit' && (
                    <rect x={cx - 5} y={cy - 5} width="10" height="10" rx="1.5" fill={color} />
                  )}
                  {type === 'dark_vessel' && (
                    <path
                      d={`M${cx - 5} ${cy - 5} L${cx + 5} ${cy + 5} M${cx + 5} ${cy - 5} L${cx - 5} ${cy + 5}`}
                      stroke={color}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  )}
                </g>
              )
            })}
          </svg>

          <p className="border-t border-[var(--blue-200)] bg-[var(--white)] px-3 py-1.5 text-[11px] text-[var(--ink-500)]">
            EEZ boundary is indicative, not a legal boundary. Click any marker to inspect details.
          </p>
        </div>
      </div>

      {/* Right Event Detail Card */}
      <div className="rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] p-4 lg:col-span-4">
        {selectedEvent ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-bold text-[var(--navy-700)]">
                <EventMarkerIcon type={normalizeEventType(selectedEvent.type)} size={16} />
                {selectedEvent.id}
              </span>
              <ForReviewChip />
            </div>

            <div>
              <h4 className="text-[15px] font-bold text-[var(--navy-900)]">
                {selectedVessel?.name ?? selectedEvent.vesselIds[0] ?? 'Unnamed vessel'}
              </h4>
              {selectedVessel && (
                <p className="mt-0.5 font-mono text-[12px] text-[var(--ink-500)]">
                  ID {selectedVessel.mmsi} &middot; {selectedVessel.flag} &middot; {selectedVessel.type}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-[10px] bg-[var(--blue-50)] p-3 text-[12px]">
              <div>
                <p className="text-[var(--ink-500)]">Duration</p>
                <p className="font-bold text-[var(--navy-900)] tabular-nums">
                  {typeof selectedEvent.durationHours === 'number'
                    ? formatDurationHours(selectedEvent.durationHours)
                    : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-[var(--ink-500)]">Offshore</p>
                <p className="font-bold text-[var(--navy-900)] tabular-nums">
                  {typeof selectedEvent.distanceFromShoreNm === 'number'
                    ? formatNm(selectedEvent.distanceFromShoreNm)
                    : 'N/A'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-[var(--ink-500)]">Start time</p>
                <p className="font-mono font-semibold text-[var(--navy-900)] tabular-nums">
                  {formatUtcTimestamp(selectedEvent.start)}
                </p>
              </div>
            </div>

            <div className="rounded-[10px] border border-[var(--blue-200)] bg-[var(--white)] p-3 text-[12px]">
              <p className="font-bold text-[var(--navy-700)]">{selectedEvent.rule.label}</p>
              <p className="mt-1 text-[var(--ink-600)]">{selectedEvent.rule.threshold}</p>
              <p className="mt-1.5 font-mono text-[11px] text-[var(--ink-500)]">
                {selectedEvent.rule.citation}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center text-[13px] text-[var(--ink-500)]">
            <Icon icon={ICONS.mapPin} width={22} height={22} className="mb-2 text-[var(--blue-500)]" />
            No vessel events returned for this query.
          </div>
        )}
      </div>
    </div>
  )
}
