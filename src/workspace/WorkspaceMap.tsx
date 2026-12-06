import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Icon } from '@iconify/react'
import {
  NIGERIA_EEZ_COORDS,
  NIGERIA_INSHORE_ZONE_COORDS,
  NIGERIAN_PLACES,
} from '../assets/nigeriaGeo'
import { EVENT_STYLES, type EventType } from '../lib/eventStyles'
import { EventMarkerIcon } from '../components/EventMarkerIcon'
import { ForReviewChip } from '../components/ForReviewChip'
import { ICONS } from '../lib/icons'
import { cleanApiLabel, formatDurationHours, formatNm, formatUtcTimestamp } from '../lib/format'
import { speak } from '../hooks/useTapToSpeak'
import { buildSelectedVesselSpeech } from '../lib/voiceNarrator'
import type { FlaggedEventDto, VesselDto } from '../services/types'
import { UseGetMapPlacesQuery, UseGetMapZonesQuery } from '../services/queries/map'
import { UseRefreshMapLayersMutation } from '../services/mutations/map'
import { useWorkspaceStore } from '../state/useWorkspaceStore'

interface WorkspaceMapProps {
  events: FlaggedEventDto[]
  vessels: VesselDto[]
}

type BasemapStyle = 'osm' | 'ocean' | 'satellite'

const KNOWN_EVENT_TYPES = new Set<EventType>([
  'ais_gap',
  'loitering',
  'encounter',
  'inshore_fishing',
  'port_visit',
  'dark_vessel',
])

const NIGERIA_EEZ_BOUNDS = L.latLngBounds([
  [1.8, 2.2],
  [7.2, 9.2],
])

const BASEMAPS: Record<
  BasemapStyle,
  { url: string; attribution: string; maxZoom: number }
> = {
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  ocean: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; GEBCO, NOAA, National Geographic',
    maxZoom: 13,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    maxZoom: 18,
  },
}

function normalizeEventType(raw: string): EventType {
  return KNOWN_EVENT_TYPES.has(raw as EventType) ? (raw as EventType) : 'ais_gap'
}

/**
 * Great-circle distance in nautical miles between two WGS84 points.
 */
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
 * Screen-space bearing angle in degrees (0 = East, 90 = South) for directional arrows.
 */
function screenBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dx = lon2 - lon1
  const dy = -(lat2 - lat1) // screen Y grows downward
  return (Math.atan2(dy, dx) * 180) / Math.PI
}

/**
 * Builds a crisp, unmistakable vessel/ship SVG DivIcon color-coded by event type.
 * When a heading angle is known (e.g. AIS gap trajectory), the ship points along its course.
 */
function buildEventDivIcon(
  type: EventType,
  isSelected: boolean,
  stepNumber?: number,
  headingDeg?: number,
): L.DivIcon {
  const color = EVENT_STYLES[type].colour
  const size = isSelected ? 36 : 26
  const c = size / 2
  const r = isSelected ? 14 : 10.5

  const halo = isSelected
    ? `<circle cx="${c}" cy="${c}" r="${c - 1}" fill="rgba(43, 134, 246, 0.24)" stroke="#2B86F6" stroke-width="1.5" />`
    : ''

  // Top-down ship silhouette (pointing right = 0deg East, rotatable to headingDeg)
  const shipRotate = typeof headingDeg === 'number' ? ` transform="rotate(${headingDeg.toFixed(1)} ${c} ${c})"` : ''
  const shipScale = isSelected ? 1.15 : 0.88

  const bgFill = type === 'ais_gap' ? '#ffffff' : color
  const bgStroke = type === 'ais_gap' ? color : '#ffffff'
  const bgStrokeW = type === 'ais_gap' ? 2.6 : 2
  const shipFill = type === 'ais_gap' ? color : '#ffffff'

  const shipSvg =
    type === 'encounter'
      ? `
        <g transform="translate(${c}, ${c}) scale(${shipScale})">
          <path d="M-7,-2.2 L1.5,-2.2 L5.5,-0.6 L1.5,1 L-7,1 Z" fill="#ffffff" />
          <path d="M7,2.6 L-1.5,2.6 L-5.5,1 L-1.5,-0.6 L7,-0.6 Z" fill="#ffffff" opacity="0.88" />
        </g>
      `
      : `
        <g${shipRotate}>
          <g transform="translate(${c}, ${c}) scale(${shipScale})">
            <path d="M-6.5,-3.2 L1.5,-3.2 L7.2,0 L1.5,3.2 L-6.5,3.2 C-7.3,3.2 -7.8,2.5 -7.8,1.7 L-7.8,-1.7 C-7.8,-2.5 -7.3,-3.2 -6.5,-3.2 Z" fill="${shipFill}" />
            <rect x="-4.5" y="-1.6" width="3.2" height="3.2" rx="0.6" fill="${type === 'ais_gap' ? '#ffffff' : color}" opacity="0.9" />
          </g>
        </g>
      `

  const badge =
    typeof stepNumber === 'number'
      ? `<span style="position:absolute;top:-5px;right:-5px;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:9999px;background:#081D3F;color:#fff;font-size:9px;font-weight:800;border:1.5px solid #fff;">${stepNumber}</span>`
      : ''

  return L.divIcon({
    className: 'poseidon-event-marker',
    html: `<div style="position:relative;width:${size}px;height:${size}px;"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block;overflow:visible;filter:drop-shadow(0 2px 3px rgba(8,29,63,0.42));">${halo}<circle cx="${c}" cy="${c}" r="${r}" fill="${bgFill}" stroke="${bgStroke}" stroke-width="${bgStrokeW}" />${shipSvg}</svg>${badge}</div>`,
    iconSize: [size, size],
    iconAnchor: [c, c],
  })
}

function buildArrowDivIcon(angleDeg: number, color: string): L.DivIcon {
  return L.divIcon({
    className: 'poseidon-arrow-marker',
    html: `<svg width="20" height="20" viewBox="0 0 20 20" style="display:block;transform:rotate(${angleDeg.toFixed(1)}deg);filter:drop-shadow(0 1px 2px rgba(8,29,63,0.4));"><path d="M4 4 L16 10 L4 16 L7.5 10 Z" fill="${color}" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round" /></svg>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  })
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function WorkspaceMap({ events, vessels }: WorkspaceMapProps) {
  const selectedEventId = useWorkspaceStore((s) => s.selectedEventId)
  const setSelectedEventId = useWorkspaceStore((s) => s.setSelectedEventId)
  const eventTypeFilter = useWorkspaceStore((s) => s.eventTypeFilter)
  const mapCommand = useWorkspaceStore((s) => s.mapCommand)

  const [basemap, setBasemap] = useState<BasemapStyle>('osm')
  const [showPorts, setShowPorts] = useState(true)
  const [onlySelectedVessel, setOnlySelectedVessel] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const zonesLayerRef = useRef<L.LayerGroup | null>(null)
  const placesLayerRef = useRef<L.LayerGroup | null>(null)
  const eventsLayerRef = useRef<L.LayerGroup | null>(null)

  // Live map layers from GET /api/map/zones & GET /api/map/places
  const { mapZonesData } = UseGetMapZonesQuery(true)
  const { mapPlacesData } = UseGetMapPlacesQuery(true)
  const { refreshMapLayersMutation, refreshMapLayersIsPending } = UseRefreshMapLayersMutation()

  // Reset vessel isolation when query events change
  useEffect(() => {
    setOnlySelectedVessel(false)
  }, [events])

  // Escape key exits full-screen control room mode + force Leaflet & tiles to fill entire viewport
  useEffect(() => {
    const syncMapSize = () => {
      const map = mapRef.current
      if (!map) return
      map.invalidateSize({ animate: false, pan: false })
      tileLayerRef.current?.redraw()
      map.setView(map.getCenter(), map.getZoom(), { animate: false })
    }

    if (!isFullscreen) {
      const raf = window.requestAnimationFrame(syncMapSize)
      const timer = window.setTimeout(syncMapSize, 180)
      return () => {
        window.cancelAnimationFrame(raf)
        window.clearTimeout(timer)
      }
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false)
    }
    window.addEventListener('keydown', handleKeyDown)

    const raf = window.requestAnimationFrame(syncMapSize)
    const timer1 = window.setTimeout(syncMapSize, 150)
    const timer2 = window.setTimeout(syncMapSize, 380)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
      window.cancelAnimationFrame(raf)
      window.clearTimeout(timer1)
      window.clearTimeout(timer2)
    }
  }, [isFullscreen])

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

  const selectedEvent =
    visibleEvents.find((e) => e.id === selectedEventId) ?? visibleEvents[0] ?? null
  const selectedVesselId = selectedEvent?.vesselIds?.[0] ?? null
  const selectedVessel = selectedVesselId ? vesselById.get(selectedVesselId) : undefined

  // All chronological events belonging to the currently selected ship
  const selectedVesselEvents = useMemo(() => {
    if (!selectedVesselId) return []
    return visibleEvents
      .filter((e) => e.vesselIds?.[0] === selectedVesselId)
      .slice()
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  }, [visibleEvents, selectedVesselId])

  const displayedEvents = useMemo(() => {
    if (onlySelectedVessel && selectedVesselId) {
      return selectedVesselEvents
    }
    return visibleEvents
  }, [onlySelectedVessel, selectedVesselId, selectedVesselEvents, visibleEvents])

  // Parse GeoJSON FeatureCollection from GET /api/map/places (or fallback to bundled places)
  const places = useMemo(() => {
    const raw = mapPlacesData?.data
    if (raw && !Array.isArray(raw) && 'type' in raw && raw.type === 'FeatureCollection') {
      return raw.features
        .map((f) => {
          const coords = f.geometry?.coordinates
          if (!coords || typeof coords[0] !== 'number' || typeof coords[1] !== 'number') {
            return null
          }
          return {
            id: String(f.id ?? f.properties?.id ?? f.properties?.name),
            name: f.properties?.name ?? String(f.id ?? ''),
            lon: coords[0],
            lat: coords[1],
          }
        })
        .filter((x): x is { id: string; name: string; lon: number; lat: number } => Boolean(x))
    }

    const list = Array.isArray(raw) ? raw : raw && 'places' in raw ? raw.places : null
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

  // Straight-line gap distance for the selected event (if it has endPosition)
  const selectedGapDistanceNm = useMemo(() => {
    if (!selectedEvent) return null
    const [lon1, lat1] = selectedEvent.position ?? []
    const [lon2, lat2] = selectedEvent.endPosition ?? []
    if (
      typeof lon1 === 'number' &&
      typeof lat1 === 'number' &&
      typeof lon2 === 'number' &&
      typeof lat2 === 'number'
    ) {
      return haversineNm(lat1, lon1, lat2, lon2)
    }
    return null
  }, [selectedEvent])

  // Helper: fit map to currently displayed events
  const fitMapToEvents = useCallback(
    (animate = true) => {
      const map = mapRef.current
      if (!map) return
      const coords: [number, number][] = []
      for (const ev of displayedEvents) {
        if (typeof ev.position?.[0] === 'number' && typeof ev.position?.[1] === 'number') {
          coords.push([ev.position[1], ev.position[0]])
        }
      }
      if (coords.length === 0) {
        map.fitBounds(NIGERIA_EEZ_BOUNDS, { padding: [24, 24], animate })
        return
      }
      if (coords.length === 1) {
        map.setView(coords[0], 9, { animate })
        return
      }
      map.fitBounds(L.latLngBounds(coords), { padding: [42, 42], maxZoom: 11, animate })
    },
    [displayedEvents],
  )

  const resetToFullEez = useCallback(() => {
    mapRef.current?.fitBounds(NIGERIA_EEZ_BOUNDS, { padding: [24, 24], animate: true })
  }, [])

  // Fit tightly around the selected vessel's full trajectory (start -> end + any multi-events)
  const fitSelectedTrajectory = useCallback(() => {
    const map = mapRef.current
    if (!map || !selectedEvent) return
    const pts: [number, number][] = []
    const targets = selectedVesselEvents.length > 0 ? selectedVesselEvents : [selectedEvent]
    for (const ev of targets) {
      if (typeof ev.position?.[0] === 'number' && typeof ev.position?.[1] === 'number') {
        pts.push([ev.position[1], ev.position[0]])
      }
      if (typeof ev.endPosition?.[0] === 'number' && typeof ev.endPosition?.[1] === 'number') {
        pts.push([ev.endPosition[1], ev.endPosition[0]])
      }
    }
    if (pts.length === 0) return
    if (pts.length === 1) {
      map.flyTo(pts[0], Math.max(map.getZoom(), 9), { duration: 0.6 })
      return
    }
    map.fitBounds(L.latLngBounds(pts), { padding: [52, 52], maxZoom: 11, animate: true })
  }, [selectedEvent, selectedVesselEvents])

  // 1. Mount Leaflet map once + ResizeObserver for smooth sidebar collapse/expand
  useEffect(() => {
    const container = mapContainerRef.current
    if (!container || mapRef.current) return

    const map = L.map(container, {
      zoomControl: true,
      scrollWheelZoom: true,
      attributionControl: true,
    })

    map.fitBounds(NIGERIA_EEZ_BOUNDS, { padding: [20, 20], animate: false })

    const tileCfg = BASEMAPS.osm
    tileLayerRef.current = L.tileLayer(tileCfg.url, {
      attribution: tileCfg.attribution,
      maxZoom: tileCfg.maxZoom,
      keepBuffer: 6,
      updateWhenIdle: false,
    }).addTo(map)

    zonesLayerRef.current = L.layerGroup().addTo(map)
    placesLayerRef.current = L.layerGroup().addTo(map)
    eventsLayerRef.current = L.layerGroup().addTo(map)

    mapRef.current = map

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ pan: false })
    })
    resizeObserver.observe(container)

    return () => {
      resizeObserver.disconnect()
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      zonesLayerRef.current = null
      placesLayerRef.current = null
      eventsLayerRef.current = null
    }
  }, [])

  // 2. Switch basemap (OSM <-> Ocean <-> Esri Satellite)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current)
    }
    const cfg = BASEMAPS[basemap]
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      keepBuffer: 6,
      updateWhenIdle: false,
    }).addTo(map)
    tileLayerRef.current.bringToBack()
  }, [basemap])

  // 3. Render maritime zones (live GeoJSON from /api/map/zones or bundled fallback)
  useEffect(() => {
    const layer = zonesLayerRef.current
    if (!layer) return
    layer.clearLayers()

    const features = mapZonesData?.data?.features
    if (features && features.length > 0) {
      const geoJsonLayer = L.geoJSON(
        {
          type: 'FeatureCollection',
          features,
        } as GeoJSON.GeoJsonObject,
        {
          style: (feature) => {
            const rawId = String(feature?.id ?? feature?.properties?.id ?? '').toLowerCase()
            const isInshore = rawId.includes('inshore')
            if (isInshore) {
              return {
                color: '#E5484D',
                weight: 1.8,
                dashArray: '5 4',
                fillColor: '#E5484D',
                fillOpacity: 0.14,
              }
            }
            return {
              color: basemap === 'satellite' ? '#93C5FD' : '#0A3D7A',
              weight: 2,
              dashArray: '7 5',
              fillColor: '#1D6FD6',
              fillOpacity: 0.04,
            }
          },
          onEachFeature: (feature, featureLayer) => {
            const rawId = String(feature?.id ?? feature?.properties?.id ?? '').toLowerCase()
            const label =
              (feature?.properties?.name as string | undefined) ||
              (rawId.includes('inshore')
                ? '5 NM Inshore Zone (Sea Fisheries Regulations 1992)'
                : 'Nigerian EEZ (indicative, not a legal boundary)')
            featureLayer.bindTooltip(escapeHtml(label), { sticky: true })
          },
        },
      )
      geoJsonLayer.addTo(layer)
    } else {
      L.polygon(
        NIGERIA_INSHORE_ZONE_COORDS.map(([lon, lat]) => [lat, lon] as [number, number]),
        {
          color: '#E5484D',
          weight: 1.8,
          dashArray: '5 4',
          fillColor: '#E5484D',
          fillOpacity: 0.14,
        },
      )
        .bindTooltip('5 NM Inshore Zone (Sea Fisheries Regulations 1992)', { sticky: true })
        .addTo(layer)

      L.polyline(
        NIGERIA_EEZ_COORDS.map(([lon, lat]) => [lat, lon] as [number, number]),
        {
          color: basemap === 'satellite' ? '#93C5FD' : '#0A3D7A',
          weight: 2,
          dashArray: '7 5',
        },
      )
        .bindTooltip('Nigerian EEZ (indicative, not a legal boundary)', { sticky: true })
        .addTo(layer)
    }
  }, [mapZonesData, basemap])

  // 4. Render Nigerian ports & oil terminals (/api/map/places)
  useEffect(() => {
    const layer = placesLayerRef.current
    if (!layer) return
    layer.clearLayers()
    if (!showPorts) return

    for (const place of places) {
      const marker = L.circleMarker([place.lat, place.lon], {
        radius: 5,
        color: '#ffffff',
        weight: 2,
        fillColor: '#0A3D7A',
        fillOpacity: 0.95,
      })

      marker.bindTooltip(escapeHtml(place.name), {
        direction: 'top',
        offset: [0, -6],
      })

      marker.bindPopup(
        `<div style="font-family:inherit;font-size:12px;line-height:1.4;">
          <strong style="color:#081D3F;">${escapeHtml(place.name)}</strong><br/>
          <span style="color:#64748B;font-family:monospace;">${place.lat.toFixed(4)}&deg;N, ${place.lon.toFixed(4)}&deg;E</span>
        </div>`,
      )

      marker.addTo(layer)
    }
  }, [places, showPorts])

  // 5. Render flagged vessel events + Spotlight selected ship trajectory & multi-event track
  useEffect(() => {
    const layer = eventsLayerRef.current
    if (!layer) return
    layer.clearLayers()

    // Map chronological step index (1, 2, 3...) for the selected vessel if it has multiple events
    const stepByEventId = new Map<string, number>()
    if (selectedVesselEvents.length > 1) {
      selectedVesselEvents.forEach((ev, idx) => {
        stepByEventId.set(ev.id, idx + 1)
      })

      // Connect consecutive events of the selected vessel chronologically
      for (let i = 0; i < selectedVesselEvents.length - 1; i++) {
        const curr = selectedVesselEvents[i]
        const next = selectedVesselEvents[i + 1]
        const fromCoord = curr.endPosition ?? curr.position
        const toCoord = next.position
        if (
          typeof fromCoord?.[0] === 'number' &&
          typeof fromCoord?.[1] === 'number' &&
          typeof toCoord?.[0] === 'number' &&
          typeof toCoord?.[1] === 'number'
        ) {
          L.polyline(
            [
              [fromCoord[1], fromCoord[0]],
              [toCoord[1], toCoord[0]],
            ],
            {
              color: '#1D6FD6',
              weight: 2.2,
              dashArray: '4 6',
              opacity: 0.85,
            },
          ).addTo(layer)
        }
      }
    }

    const hasSelection = Boolean(selectedEvent)

    for (const ev of displayedEvents) {
      const lon = ev.position?.[0]
      const lat = ev.position?.[1]
      if (typeof lon !== 'number' || typeof lat !== 'number') continue

      const type = normalizeEventType(ev.type)
      const styleSpec = EVENT_STYLES[type]
      const isSelected = selectedEvent?.id === ev.id
      const isSameVessel = Boolean(selectedVesselId && ev.vesselIds?.[0] === selectedVesselId)
      const vessel = ev.vesselIds?.[0] ? vesselById.get(ev.vesselIds[0]) : undefined
      const vesselName =
        vessel?.name || `Vessel ${vessel?.mmsi || ev.vesselIds[0]?.slice(0, 8) || 'Unknown'}`

      // Dashed polyline for AIS gaps with reappearance coordinates
      const endLon = ev.endPosition?.[0]
      const endLat = ev.endPosition?.[1]
      if (
        type === 'ais_gap' &&
        typeof endLon === 'number' &&
        typeof endLat === 'number'
      ) {
        if (isSelected) {
          // Bold spotlighted trajectory with white halo + directional arrowhead
          L.polyline(
            [
              [lat, lon],
              [endLat, endLon],
            ],
            {
              color: '#ffffff',
              weight: 6,
              opacity: 0.85,
            },
          ).addTo(layer)

          L.polyline(
            [
              [lat, lon],
              [endLat, endLon],
            ],
            {
              color: styleSpec.colour,
              weight: 3.4,
              dashArray: '8 6',
              opacity: 1,
            },
          ).addTo(layer)

          const midLat = (lat + endLat) / 2
          const midLon = (lon + endLon) / 2
          const angle = screenBearingDeg(lat, lon, endLat, endLon)
          L.marker([midLat, midLon], {
            icon: buildArrowDivIcon(angle, styleSpec.colour),
            interactive: false,
            zIndexOffset: 900,
          }).addTo(layer)

          const distNm = haversineNm(lat, lon, endLat, endLon)
          L.circleMarker([endLat, endLon], {
            radius: 6.5,
            color: '#ffffff',
            weight: 2.2,
            fillColor: styleSpec.colour,
            fillOpacity: 1,
          })
            .bindTooltip(
              `<strong>Reappeared</strong> · ${escapeHtml(vesselName)}<br/>${distNm.toFixed(1)} NM from last signal`,
              {
                direction: 'top',
                offset: [0, -6],
              },
            )
            .addTo(layer)
        } else {
          // Non-selected AIS gap lines dim gracefully when another ship is spotlighted
          L.polyline(
            [
              [lat, lon],
              [endLat, endLon],
            ],
            {
              color: styleSpec.colour,
              weight: isSameVessel ? 2.2 : 1.4,
              dashArray: '6 5',
              opacity: isSameVessel ? 0.8 : hasSelection ? 0.22 : 0.65,
            },
          ).addTo(layer)

          L.circleMarker([endLat, endLon], {
            radius: 3,
            color: '#ffffff',
            weight: 1,
            fillColor: styleSpec.colour,
            fillOpacity: isSameVessel ? 0.9 : hasSelection ? 0.35 : 0.8,
          })
            .bindTooltip(`${escapeHtml(vesselName)} · Tracker reappeared`, {
              direction: 'top',
            })
            .addTo(layer)
        }
      }

      const stepNumber = isSameVessel ? stepByEventId.get(ev.id) : undefined
      const headingDeg =
        typeof endLon === 'number' && typeof endLat === 'number'
          ? screenBearingDeg(lat, lon, endLat, endLon)
          : undefined
      const marker = L.marker([lat, lon], {
        icon: buildEventDivIcon(type, isSelected, stepNumber, headingDeg),
        opacity: !hasSelection || isSelected || isSameVessel ? 1 : 0.65,
        zIndexOffset: isSelected ? 1000 : isSameVessel ? 500 : 100,
      })

      const durationText =
        typeof ev.durationHours === 'number' ? ` · ${formatDurationHours(ev.durationHours)}` : ''
      const stepLabel = stepNumber ? ` (#${stepNumber})` : ''
      const startRole = type === 'ais_gap' ? ' · Signal went off' : ''
      marker.bindTooltip(
        `<strong>${escapeHtml(vesselName)}${stepLabel}</strong><br/>${escapeHtml(styleSpec.label)}${startRole}${escapeHtml(durationText)}`,
        {
          direction: 'top',
          offset: [0, -10],
        },
      )

      marker.on('click', () => {
        setSelectedEventId(ev.id)
      })

      marker.addTo(layer)
    }
  }, [
    displayedEvents,
    selectedEvent,
    selectedVesselId,
    selectedVesselEvents,
    vesselById,
    setSelectedEventId,
  ])

  // 6. Auto-fit bounds whenever a new set of events arrives (unless focusing a specific clicked event)
  useEffect(() => {
    if (mapCommand?.type === 'focus_event' && mapCommand.eventId) {
      return
    }
    if (displayedEvents.length > 0) {
      fitMapToEvents(false)
    }
  }, [events, eventTypeFilter, onlySelectedVessel, fitMapToEvents, displayedEvents.length, mapCommand])

  // 7. Execute voice & table-click map commands (zoom_to, zoom_in, zoom_out, focus_event)
  const lastHandledCmdRef = useRef<number | null>(null)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapCommand || lastHandledCmdRef.current === mapCommand.id) return
    lastHandledCmdRef.current = mapCommand.id

    if (mapCommand.type === 'focus_event' && mapCommand.eventId) {
      const targetEv = visibleEvents.find((e) => e.id === mapCommand.eventId)
      if (!targetEv) return
      const targetVesselId = targetEv.vesselIds?.[0]
      const vesselEvs = targetVesselId
        ? visibleEvents.filter((e) => e.vesselIds?.[0] === targetVesselId)
        : [targetEv]
      const pts: [number, number][] = []
      for (const ev of vesselEvs) {
        if (typeof ev.position?.[0] === 'number' && typeof ev.position?.[1] === 'number') {
          pts.push([ev.position[1], ev.position[0]])
        }
        if (typeof ev.endPosition?.[0] === 'number' && typeof ev.endPosition?.[1] === 'number') {
          pts.push([ev.endPosition[1], ev.endPosition[0]])
        }
      }
      if (pts.length === 1) {
        map.flyTo(pts[0], 10, { duration: 0.65 })
      } else if (pts.length > 1) {
        map.fitBounds(L.latLngBounds(pts), { padding: [56, 56], maxZoom: 11, animate: true })
      }
      return
    }

    if (mapCommand.type === 'zoom_in') {
      map.zoomIn(1, { animate: true })
      return
    }
    if (mapCommand.type === 'zoom_out') {
      map.zoomOut(1, { animate: true })
      return
    }
    if (mapCommand.type === 'zoom_to') {
      const targetId = (mapCommand.placeId || '').toLowerCase().trim()
      const targetName = (mapCommand.placeName || '').toLowerCase().trim()

      if (mapCommand.placeKind === 'zone') {
        const features = mapZonesData?.data?.features ?? []
        const matchedZone = features.find((f) => {
          const fid = String(f.id ?? f.properties?.id ?? '').toLowerCase()
          const fname = String(f.properties?.name ?? '').toLowerCase()
          return (
            (targetId && (fid === targetId || fid.includes(targetId))) ||
            (targetName && fname.includes(targetName))
          )
        })
        if (matchedZone) {
          const bounds = L.geoJSON(matchedZone as GeoJSON.GeoJsonObject).getBounds()
          if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [36, 36], animate: true })
            return
          }
        }
        if (targetId.includes('inshore') || targetName.includes('inshore')) {
          const pts = NIGERIA_INSHORE_ZONE_COORDS.map(([lon, lat]) => [lat, lon] as [number, number])
          map.fitBounds(L.latLngBounds(pts), { padding: [36, 36], animate: true })
          return
        }
        map.fitBounds(NIGERIA_EEZ_BOUNDS, { padding: [24, 24], animate: true })
        return
      }

      // Match against /api/map/places (or fallback NIGERIAN_PLACES)
      const matchedPlace = places.find((p) => {
        const pid = p.id.toLowerCase()
        const pname = p.name.toLowerCase()
        return (
          (targetId && (pid === targetId || pid.includes(targetId) || pname.includes(targetId))) ||
          (targetName && (pname === targetName || pname.includes(targetName)))
        )
      })
      if (matchedPlace) {
        map.flyTo([matchedPlace.lat, matchedPlace.lon], 10, { duration: 0.75 })
      }
    }
  }, [mapCommand, mapZonesData, places, visibleEvents])

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col gap-3 bg-[var(--blue-50)] p-2.5 sm:p-4 lg:flex-row'
          : 'grid grid-cols-1 gap-4 lg:grid-cols-12'
      }
    >
      <div className={isFullscreen ? 'flex min-h-0 flex-1 flex-col' : 'lg:col-span-8'}>
        <div
          className={`relative flex flex-col overflow-hidden rounded-[12px] border border-[var(--blue-200)] bg-[var(--map-ocean)] ${
            isFullscreen ? 'h-full flex-1 shadow-[var(--shadow-float)]' : ''
          }`}
        >
          {/* Map Toolbar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--blue-200)] bg-[var(--white)] px-2.5 py-2 text-[12px] sm:px-3">
            <span className="font-bold text-[var(--navy-900)]">
              Nigerian Waters Map ({displayedEvents.length} flagged)
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Map / Ocean / Satellite Switcher (all 100% free, zero API key) */}
              <div className="inline-flex rounded-md border border-[var(--blue-200)] bg-[var(--blue-50)] p-0.5">
                <button
                  type="button"
                  onClick={() => setBasemap('osm')}
                  className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                    basemap === 'osm'
                      ? 'bg-[var(--white)] text-[var(--navy-900)] shadow-xs'
                      : 'text-[var(--ink-600)] hover:text-[var(--navy-900)]'
                  }`}
                >
                  Map
                </button>
                <button
                  type="button"
                  onClick={() => setBasemap('ocean')}
                  className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                    basemap === 'ocean'
                      ? 'bg-[var(--white)] text-[var(--navy-900)] shadow-xs'
                      : 'text-[var(--ink-600)] hover:text-[var(--navy-900)]'
                  }`}
                >
                  Ocean
                </button>
                <button
                  type="button"
                  onClick={() => setBasemap('satellite')}
                  className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                    basemap === 'satellite'
                      ? 'bg-[var(--white)] text-[var(--navy-900)] shadow-xs'
                      : 'text-[var(--ink-600)] hover:text-[var(--navy-900)]'
                  }`}
                >
                  Satellite
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowPorts((v) => !v)}
                className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                  showPorts
                    ? 'border-[var(--blue-300)] bg-[var(--blue-100)] text-[var(--navy-900)]'
                    : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--ink-600)] hover:bg-[var(--blue-50)]'
                }`}
              >
                Ports
              </button>

              {displayedEvents.length > 0 && (
                <button
                  type="button"
                  onClick={() => fitMapToEvents(true)}
                  className="cursor-pointer rounded-md border border-[var(--blue-200)] bg-[var(--blue-50)] px-2.5 py-1 text-[11px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-100)]"
                >
                  Zoom to results
                </button>
              )}

              <button
                type="button"
                onClick={resetToFullEez}
                className="cursor-pointer rounded-md border border-[var(--blue-200)] bg-[var(--blue-50)] px-2.5 py-1 text-[11px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-100)]"
              >
                Full EEZ
              </button>

              <button
                type="button"
                onClick={() => refreshMapLayersMutation()}
                disabled={refreshMapLayersIsPending}
                className="cursor-pointer rounded-md border border-[var(--blue-200)] bg-[var(--blue-50)] px-2.5 py-1 text-[11px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-100)] disabled:opacity-50"
              >
                {refreshMapLayersIsPending ? 'Refreshing…' : 'Refresh layers'}
              </button>

              {/* Control-room Full Screen / Enlarge Toggle */}
              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                title={isFullscreen ? 'Exit full screen (Esc)' : 'Enlarge map full screen'}
                aria-label={isFullscreen ? 'Exit full screen map' : 'Enlarge map full screen'}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                  isFullscreen
                    ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-[var(--white)] hover:bg-[var(--navy-700)]'
                    : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--navy-700)] hover:bg-[var(--blue-100)]'
                }`}
              >
                <Icon
                  icon={isFullscreen ? ICONS.minimize2 : ICONS.maximize2}
                  width={13}
                  height={13}
                  aria-hidden="true"
                />
                {isFullscreen && <span>Exit</span>}
              </button>
            </div>
          </div>

          {/* Interactive Leaflet Map Canvas (isolated stacking context so modals stay above) */}
          <div
            ref={mapContainerRef}
            data-lenis-prevent
            className={`isolate z-0 w-full overscroll-contain ${
              isFullscreen ? 'min-h-[260px] flex-1' : 'h-[280px] sm:h-[360px] lg:h-[420px]'
            }`}
            aria-label="Interactive map of Nigerian waters showing maritime zones, ports, and flagged vessel events"
          />

          {/* Readable Map Legend + Indicative EEZ Note */}
          <div className="border-t border-[var(--blue-200)] bg-[var(--white)] px-3 py-2 text-[11px] text-[var(--ink-600)]">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <EventMarkerIcon type="ais_gap" size={13} />
                Tracker off (arrow = gap path)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <EventMarkerIcon type="inshore_fishing" size={13} />
                Inshore fishing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <EventMarkerIcon type="encounter" size={13} />
                Vessels met
              </span>
              <span className="inline-flex items-center gap-1.5">
                <EventMarkerIcon type="loitering" size={13} />
                Stopping offshore
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[var(--white)] bg-[var(--navy-700)] ring-1 ring-[var(--navy-700)]/40" />
                Port / terminal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0 w-4 border-t-2 border-dashed border-[var(--zone-inshore)]" />
                5 NM zone
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0 w-4 border-t-2 border-dashed border-[var(--navy-700)]" />
                EEZ (indicative)
              </span>
            </div>
            <p className="mt-1 text-[10.5px] text-[var(--ink-500)]">
              EEZ boundary is indicative, not a legal boundary. Click any vessel marker to spotlight its trajectory.
            </p>
          </div>
        </div>
      </div>

      {/* Right Vessel Identity & Trajectory Detail Card */}
      <div
        className={`rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] p-3 sm:p-4 ${
          isFullscreen
            ? 'max-h-[36dvh] shrink-0 overflow-y-auto shadow-[var(--shadow-card)] lg:max-h-none lg:w-[340px]'
            : 'lg:col-span-4'
        }`}
      >
        {selectedEvent ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-[12px] font-bold text-[var(--navy-700)]">
                <EventMarkerIcon type={normalizeEventType(selectedEvent.type)} size={16} />
                <span className="truncate">{selectedEvent.id.slice(0, 12)}</span>
              </span>
              <ForReviewChip />
            </div>

            {/* Vessel Identity */}
            <div>
              <h4 className="break-words text-[15px] font-bold text-[var(--navy-900)]">
                {selectedVessel?.name ||
                  `Vessel ${selectedVessel?.mmsi || selectedEvent.vesselIds[0]?.slice(0, 8) || 'Unknown'}`}
              </h4>
              <p className="mt-0.5 font-mono text-[11.5px] text-[var(--ink-500)]">
                MMSI {selectedVessel?.mmsi || 'N/A'} &middot; {selectedVessel?.flag || 'Flag N/A'}{' '}
                &middot; {cleanApiLabel(selectedVessel?.type) || 'Vessel'}
              </p>

              {/* Vessel Trajectory Actions */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={fitSelectedTrajectory}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--blue-200)] bg-[var(--blue-50)] px-2.5 py-1 text-[11px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-100)]"
                >
                  <Icon icon={ICONS.compass} width={13} height={13} aria-hidden="true" />
                  Fit track
                </button>
                <button
                  type="button"
                  onClick={() => speak(buildSelectedVesselSpeech(selectedEvent, selectedVessel))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--blue-200)] bg-[var(--white)] px-2.5 py-1 text-[11px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-50)]"
                >
                  <Icon icon={ICONS.volume2} width={13} height={13} aria-hidden="true" />
                  Explain ship
                </button>
                {selectedVesselEvents.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setOnlySelectedVessel((v) => !v)}
                    className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      onlySelectedVessel
                        ? 'border-[var(--blue-600)] bg-[var(--blue-600)] text-[var(--white)]'
                        : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--navy-700)] hover:bg-[var(--blue-50)]'
                    }`}
                  >
                    {onlySelectedVessel
                      ? `Showing this vessel (${selectedVesselEvents.length})`
                      : `Only this vessel (${selectedVesselEvents.length})`}
                  </button>
                )}
              </div>
            </div>

            {/* Trajectory Start -> End Timeline */}
            <div className="space-y-2 rounded-[10px] bg-[var(--blue-50)] p-3 text-[12px]">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[11px] text-[var(--ink-500)]">Duration</p>
                  <p className="font-bold text-[var(--navy-900)] tabular-nums">
                    {typeof selectedEvent.durationHours === 'number'
                      ? formatDurationHours(selectedEvent.durationHours)
                      : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--ink-500)]">Offshore</p>
                  <p className="font-bold text-[var(--navy-900)] tabular-nums">
                    {typeof selectedEvent.distanceFromShoreNm === 'number'
                      ? formatNm(selectedEvent.distanceFromShoreNm)
                      : 'N/A'}
                  </p>
                </div>
              </div>

              <div className="border-t border-[var(--blue-200)] pt-2">
                <p className="text-[11px] font-bold text-[var(--navy-700)]">
                  {selectedEvent.type === 'ais_gap' ? 'Start (Signal off)' : 'Start position'}
                </p>
                <p className="font-mono text-[11px] font-semibold text-[var(--navy-900)] tabular-nums">
                  {formatUtcTimestamp(selectedEvent.start)}
                </p>
                {typeof selectedEvent.position?.[0] === 'number' &&
                  typeof selectedEvent.position?.[1] === 'number' && (
                    <p className="font-mono text-[11px] text-[var(--ink-500)] tabular-nums">
                      {selectedEvent.position[1].toFixed(4)}&deg;N,{' '}
                      {selectedEvent.position[0].toFixed(4)}&deg;E
                    </p>
                  )}
              </div>

              {selectedEvent.end && (
                <div className="border-t border-[var(--blue-200)] pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold text-[var(--navy-700)]">
                      {selectedEvent.type === 'ais_gap' ? 'End (Reappeared)' : 'End time'}
                    </p>
                    {selectedGapDistanceNm !== null && (
                      <span className="rounded bg-[var(--white)] px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[var(--navy-700)] tabular-nums">
                        {formatNm(selectedGapDistanceNm)} gap
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[11px] font-semibold text-[var(--navy-900)] tabular-nums">
                    {formatUtcTimestamp(selectedEvent.end)}
                  </p>
                  {typeof selectedEvent.endPosition?.[0] === 'number' &&
                    typeof selectedEvent.endPosition?.[1] === 'number' && (
                      <p className="font-mono text-[11px] text-[var(--ink-500)] tabular-nums">
                        {selectedEvent.endPosition[1].toFixed(4)}&deg;N,{' '}
                        {selectedEvent.endPosition[0].toFixed(4)}&deg;E
                      </p>
                    )}
                </div>
              )}
            </div>

            {/* Rule & Source Citation */}
            <div className="rounded-[10px] border border-[var(--blue-200)] bg-[var(--white)] p-3 text-[12px]">
              <p className="font-bold text-[var(--navy-700)]">{selectedEvent.rule.label}</p>
              <p className="mt-1 text-[var(--ink-600)]">{selectedEvent.rule.threshold}</p>
              <p className="mt-1.5 break-words font-mono text-[11px] text-[var(--ink-500)]">
                {selectedEvent.rule.citation}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center text-[13px] text-[var(--ink-500)]">
            <Icon
              icon={ICONS.mapPin}
              width={22}
              height={22}
              className="mb-2 text-[var(--blue-500)]"
            />
            No vessel events returned for this query.
          </div>
        )}
      </div>
    </div>
  )
}
