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
import { exportReplayVideo } from '../lib/replayVideoExporter'
import { showPoseidonToast } from '../utils/toast'
import type { FlaggedEventDto, VesselDto } from '../services/types'
import { UseGetMapPlacesQuery, UseGetMapZonesQuery } from '../services/queries/map'
import { useMapSentinelMutation, UseRefreshMapLayersMutation } from '../services/mutations/map'
import { useWorkspaceStore } from '../state/useWorkspaceStore'

interface WorkspaceMapProps {
  events: FlaggedEventDto[]
  vessels: VesselDto[]
  onGenerateBriefing?: () => void
  briefingPending?: boolean
}

type BasemapStyle = 'osm' | 'ocean' | 'satellite'
type ReplayPhase = 'active' | 'dark' | 'reappeared'

const REPLAY_DURATION_MS = 10_000
const PHASE_DARK_START = 0.22
const PHASE_REAPPEAR_START = 0.86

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
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ, TomTom, Intermap',
    maxZoom: 18,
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

function buildReplayShipIcon(
  headingDeg: number,
  phase: ReplayPhase,
  accentColor: string,
): L.DivIcon {
  const size = 44
  const c = size / 2
  const ring =
    phase === 'dark'
      ? `<circle cx="${c}" cy="${c}" r="18" fill="rgba(245, 158, 11, 0.16)" stroke="${accentColor}" stroke-width="2" stroke-dasharray="4 3" />`
      : phase === 'reappeared'
        ? `<circle cx="${c}" cy="${c}" r="19" fill="rgba(29, 111, 214, 0.24)" stroke="#ffffff" stroke-width="2.2" />`
        : `<circle cx="${c}" cy="${c}" r="17" fill="rgba(16, 185, 129, 0.2)" stroke="#10B981" stroke-width="2" />`

  const hullFill = phase === 'dark' ? '#081D3F' : '#1D6FD6'
  const hullStroke = phase === 'dark' ? accentColor : '#ffffff'
  const hullOpacity = phase === 'dark' ? '0.72' : '1'

  return L.divIcon({
    className: 'poseidon-replay-ship',
    html: `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block;overflow:visible;filter:drop-shadow(0 3px 6px rgba(8,29,63,0.48));">${ring}<g transform="rotate(${headingDeg.toFixed(1)} ${c} ${c})"><g transform="translate(${c}, ${c}) scale(1.45)" opacity="${hullOpacity}"><path d="M-7,-3.5 L2,-3.5 L8,0 L2,3.5 L-7,3.5 C-7.9,3.5 -8.4,2.8 -8.4,1.9 L-8.4,-1.9 C-8.4,-2.8 -7.9,-3.5 -7,-3.5 Z" fill="${hullFill}" stroke="${hullStroke}" stroke-width="1.2" /><rect x="-4.5" y="-1.7" width="3.4" height="3.4" rx="0.6" fill="#ffffff" opacity="0.9" /></g></g></svg>`,
    iconSize: [size, size],
    iconAnchor: [c, c],
  })
}

function buildReplayBeaconIcon(label: string, bg: string): L.DivIcon {
  return L.divIcon({
    className: 'poseidon-replay-beacon',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;white-space:nowrap;transform:translate(-50%,-135%);background:${bg};color:#ffffff;font-size:10px;font-weight:800;letter-spacing:0.04em;padding:3px 8px;border-radius:9999px;border:1.5px solid #ffffff;box-shadow:0 3px 8px rgba(8,29,63,0.38);">${escapeHtml(label)}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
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

export function WorkspaceMap({
  events,
  vessels,
  onGenerateBriefing,
  briefingPending = false,
}: WorkspaceMapProps) {
  const selectedEventId = useWorkspaceStore((s) => s.selectedEventId)
  const setSelectedEventId = useWorkspaceStore((s) => s.setSelectedEventId)
  const eventTypeFilter = useWorkspaceStore((s) => s.eventTypeFilter)
  const mapCommand = useWorkspaceStore((s) => s.mapCommand)

  const [basemap, setBasemap] = useState<BasemapStyle>('osm')
  const [showPorts, setShowPorts] = useState(true)
  const [onlySelectedVessel, setOnlySelectedVessel] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [mapReadyTick, setMapReadyTick] = useState(0)

  // Vessel Replay state (10-second animated journey playback + video export + draggable HUD)
  const [replayOpen, setReplayOpen] = useState(false)
  const [replayPlaying, setReplayPlaying] = useState(false)
  const [replayProgress, setReplayProgress] = useState(0)
  const [exportProgress, setExportProgress] = useState<number | null>(null)
  const [hudOffset, setHudOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const hudDragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    origX: number
    origY: number
  } | null>(null)

  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const zonesLayerRef = useRef<L.LayerGroup | null>(null)
  const placesLayerRef = useRef<L.LayerGroup | null>(null)
  const eventsLayerRef = useRef<L.LayerGroup | null>(null)
  const replayLayerRef = useRef<L.LayerGroup | null>(null)
  const replayProgressRef = useRef(0)
  const replayRafRef = useRef<number | null>(null)

  // Live map layers from GET /api/map/zones & GET /api/map/places
  const { mapZonesData } = UseGetMapZonesQuery(true)
  const { mapPlacesData } = UseGetMapPlacesQuery(true)
  const { refreshMapLayersMutation, refreshMapLayersIsPending } = UseRefreshMapLayersMutation()
  const { sentinelMutationAsync, sentinelData, sentinelIsPending } = useMapSentinelMutation()
  const [sentinelEnabled, setSentinelEnabled] = useState(false)

  // Reset vessel isolation when query events change
  useEffect(() => {
    setOnlySelectedVessel(false)
  }, [events])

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
    if (onlySelectedVessel && selectedEvent) {
      return selectedVesselEvents.length > 0 ? selectedVesselEvents : [selectedEvent]
    }
    return visibleEvents
  }, [onlySelectedVessel, selectedEvent, selectedVesselEvents, visibleEvents])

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

  // Compute replay route geometry (approach -> start -> end) for the selected vessel
  const replayGeometry = useMemo(() => {
    if (!selectedEvent) return null
    const lon1 = selectedEvent.position?.[0]
    const lat1 = selectedEvent.position?.[1]
    if (typeof lon1 !== 'number' || typeof lat1 !== 'number') return null

    const rawEndLon = selectedEvent.endPosition?.[0]
    const rawEndLat = selectedEvent.endPosition?.[1]
    const hasExplicitEnd = typeof rawEndLon === 'number' && typeof rawEndLat === 'number'

    // If no explicit endPosition (e.g. loitering/inshore fishing), create a short drift vector
    const endLat = hasExplicitEnd ? (rawEndLat as number) : lat1 - 0.08
    const endLon = hasExplicitEnd ? (rawEndLon as number) : lon1 + 0.14

    // Build a realistic approach vector leading into the point where signal went off
    const dLat = endLat - lat1
    const dLon = endLon - lon1
    const approachLat = lat1 - dLat * 0.24
    const approachLon = lon1 - dLon * 0.24

    const totalHours =
      typeof selectedEvent.durationHours === 'number' && selectedEvent.durationHours > 0
        ? selectedEvent.durationHours
        : 12
    const gapNm = hasExplicitEnd ? haversineNm(lat1, lon1, endLat, endLon) : null
    const headingDeg = screenBearingDeg(lat1, lon1, endLat, endLon)
    const startMs = Date.parse(selectedEvent.start)
    const endMs = selectedEvent.end ? Date.parse(selectedEvent.end) : startMs + totalHours * 3600_000

    return {
      approach: [approachLat, approachLon] as [number, number],
      start: [lat1, lon1] as [number, number],
      end: [endLat, endLon] as [number, number],
      hasExplicitEnd,
      totalHours,
      gapNm,
      headingDeg,
      startMs: Number.isNaN(startMs) ? Date.now() : startMs,
      endMs: Number.isNaN(endMs) ? Date.now() + totalHours * 3600_000 : endMs,
      type: normalizeEventType(selectedEvent.type),
    }
  }, [selectedEvent])

  const closeReplay = useCallback(() => {
    if (replayRafRef.current !== null) {
      window.cancelAnimationFrame(replayRafRef.current)
      replayRafRef.current = null
    }
    setReplayPlaying(false)
    setReplayOpen(false)
    setReplayProgress(0)
    setHudOffset({ x: 0, y: 0 })
    replayProgressRef.current = 0
    replayLayerRef.current?.clearLayers()
  }, [])

  const handleHudPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('button, input, a')) return
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      hudDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: hudOffset.x,
        origY: hudOffset.y,
      }
    },
    [hudOffset.x, hudOffset.y],
  )

  const handleHudPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = hudDragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    e.stopPropagation()
    setHudOffset({
      x: drag.origX + (e.clientX - drag.startX),
      y: drag.origY + (e.clientY - drag.startY),
    })
  }, [])

  const handleHudPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = hudDragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    e.stopPropagation()
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore if capture already released
    }
    hudDragRef.current = null
  }, [])

  const startReplay = useCallback(() => {
    if (!replayGeometry) return
    const map = mapRef.current
    if (map) {
      const bounds = L.latLngBounds([
        replayGeometry.approach,
        replayGeometry.start,
        replayGeometry.end,
      ])
      map.fitBounds(bounds, { padding: [70, 70], maxZoom: 10, animate: true })
    }
    replayProgressRef.current = 0
    setReplayProgress(0)
    setReplayOpen(true)
    setReplayPlaying(true)
  }, [replayGeometry])

  const handleDownloadReplayVideo = useCallback(async () => {
    if (!replayGeometry || !selectedEvent || exportProgress !== null) return
    const vesselName =
      selectedVessel?.name ||
      `Vessel ${selectedVessel?.mmsi || selectedEvent.vesselIds[0]?.slice(0, 8) || 'Unknown'}`

    setExportProgress(1)
    try {
      await exportReplayVideo(
        {
          vesselName,
          mmsi: selectedVessel?.mmsi,
          flag: selectedVessel?.flag,
          vesselType: selectedVessel?.type,
          eventType: replayGeometry.type,
          ruleLabel: selectedEvent.rule.label,
          ruleThreshold: selectedEvent.rule.threshold,
          ruleCitation: selectedEvent.rule.citation,
          approach: replayGeometry.approach,
          start: replayGeometry.start,
          end: replayGeometry.end,
          totalHours: replayGeometry.totalHours,
          gapNm: replayGeometry.gapNm,
          startMs: replayGeometry.startMs,
          endMs: replayGeometry.endMs,
          tileUrlTemplate: BASEMAPS[basemap].url,
        },
        (pct) => setExportProgress(pct),
      )
      showPoseidonToast('success', 'Vessel replay video downloaded.')
    } catch (err) {
      showPoseidonToast(
        'error',
        err instanceof Error ? err.message : 'Could not export replay video in this browser.',
      )
    } finally {
      setExportProgress(null)
    }
  }, [basemap, exportProgress, replayGeometry, selectedEvent, selectedVessel])

  // Stop replay cleanly when switching to a different vessel or query
  useEffect(() => {
    closeReplay()
  }, [selectedEvent?.id, events, closeReplay])

  // Drive the 10-second 60fps replay clock
  useEffect(() => {
    if (!replayOpen || !replayPlaying) {
      if (replayRafRef.current !== null) {
        window.cancelAnimationFrame(replayRafRef.current)
        replayRafRef.current = null
      }
      return
    }

    let lastTime = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 100)
      lastTime = now
      const next = Math.min(1, replayProgressRef.current + dt / REPLAY_DURATION_MS)
      replayProgressRef.current = next
      setReplayProgress(next)
      if (next >= 1) {
        setReplayPlaying(false)
        replayRafRef.current = null
        return
      }
      replayRafRef.current = window.requestAnimationFrame(tick)
    }

    replayRafRef.current = window.requestAnimationFrame(tick)
    return () => {
      if (replayRafRef.current !== null) {
        window.cancelAnimationFrame(replayRafRef.current)
        replayRafRef.current = null
      }
    }
  }, [replayOpen, replayPlaying])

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

  // Keep a ref to fitMapToEvents so fullscreen toggle only re-fits on toggle itself
  const fitMapToEventsRef = useRef(fitMapToEvents)
  useEffect(() => {
    fitMapToEventsRef.current = fitMapToEvents
  }, [fitMapToEvents])

  // Escape key & body scroll lock while in full-screen control room mode
  useEffect(() => {
    if (!isFullscreen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isFullscreen])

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

  // 1. Mount a fresh Leaflet map whenever container mounts or switches between inline & fullscreen
  useEffect(() => {
    const container = mapContainerRef.current
    if (!container) return

    const map = L.map(container, {
      zoomControl: true,
      scrollWheelZoom: true,
      dragging: true,
      touchZoom: true,
      doubleClickZoom: true,
      boxZoom: true,
      keyboard: true,
      fadeAnimation: false,
      minZoom: 3,
      maxZoom: 18,
      attributionControl: true,
    })

    zonesLayerRef.current = L.layerGroup().addTo(map)
    placesLayerRef.current = L.layerGroup().addTo(map)
    eventsLayerRef.current = L.layerGroup().addTo(map)
    replayLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    fitMapToEventsRef.current(false)
    setMapReadyTick((t) => t + 1)

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false, pan: false })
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
      replayLayerRef.current = null
    }
  }, [isFullscreen])

  // 2. Attach & switch basemap (Esri Street Map <-> Esri Ocean <-> Esri Satellite)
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
      keepBuffer: 2,
    }).addTo(map)
    tileLayerRef.current.bringToBack()
  }, [basemap, mapReadyTick])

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
  }, [mapZonesData, basemap, mapReadyTick])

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
  }, [places, showPorts, mapReadyTick])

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
    mapReadyTick,
  ])

  // 5b. Render animated Vessel Replay overlay layer on top of static markers
  useEffect(() => {
    const layer = replayLayerRef.current
    if (!layer) return
    layer.clearLayers()
    if (!replayOpen || !replayGeometry) return

    const { approach, start, end, headingDeg, type } = replayGeometry
    const accentColor = EVENT_STYLES[type].colour
    const p = replayProgress

    let phase: ReplayPhase = 'active'
    let shipPos: [number, number] = approach

    if (p < PHASE_DARK_START) {
      phase = 'active'
      const t = p / PHASE_DARK_START
      shipPos = [
        approach[0] + (start[0] - approach[0]) * t,
        approach[1] + (start[1] - approach[1]) * t,
      ]
      L.polyline([approach, shipPos], {
        color: '#ffffff',
        weight: 6,
        opacity: 0.85,
      }).addTo(layer)
      L.polyline([approach, shipPos], {
        color: '#1D6FD6',
        weight: 3.4,
        opacity: 1,
      }).addTo(layer)
    } else if (p < PHASE_REAPPEAR_START) {
      phase = 'dark'
      const t = (p - PHASE_DARK_START) / (PHASE_REAPPEAR_START - PHASE_DARK_START)
      shipPos = [
        start[0] + (end[0] - start[0]) * t,
        start[1] + (end[1] - start[1]) * t,
      ]
      L.polyline([approach, start], {
        color: '#1D6FD6',
        weight: 3,
        opacity: 0.9,
      }).addTo(layer)
      L.polyline([start, shipPos], {
        color: '#ffffff',
        weight: 6.5,
        opacity: 0.85,
      }).addTo(layer)
      L.polyline([start, shipPos], {
        color: accentColor,
        weight: 3.6,
        dashArray: '8 6',
        opacity: 1,
      }).addTo(layer)

      L.circleMarker(start, {
        radius: 7,
        color: '#ffffff',
        weight: 2.2,
        fillColor: accentColor,
        fillOpacity: 1,
      }).addTo(layer)
      L.marker(start, {
        icon: buildReplayBeaconIcon(
          type === 'ais_gap' ? 'SIGNAL OFF' : EVENT_STYLES[type].label.toUpperCase(),
          '#B45309',
        ),
        interactive: false,
        zIndexOffset: 1400,
      }).addTo(layer)
    } else {
      phase = 'reappeared'
      shipPos = end
      L.polyline([approach, start], {
        color: '#1D6FD6',
        weight: 3,
        opacity: 0.85,
      }).addTo(layer)
      L.polyline([start, end], {
        color: '#ffffff',
        weight: 6.5,
        opacity: 0.85,
      }).addTo(layer)
      L.polyline([start, end], {
        color: accentColor,
        weight: 3.6,
        dashArray: '8 6',
        opacity: 1,
      }).addTo(layer)

      L.circleMarker(start, {
        radius: 6.5,
        color: '#ffffff',
        weight: 2,
        fillColor: accentColor,
        fillOpacity: 1,
      }).addTo(layer)
      L.marker(start, {
        icon: buildReplayBeaconIcon(
          type === 'ais_gap' ? 'SIGNAL OFF' : 'START',
          '#B45309',
        ),
        interactive: false,
        zIndexOffset: 1350,
      }).addTo(layer)

      L.marker(end, {
        icon: buildReplayBeaconIcon(
          type === 'ais_gap' ? 'REAPPEARED' : 'FLAGGED END',
          '#1D6FD6',
        ),
        interactive: false,
        zIndexOffset: 1450,
      }).addTo(layer)
    }

    L.marker(shipPos, {
      icon: buildReplayShipIcon(headingDeg, phase, accentColor),
      interactive: false,
      zIndexOffset: 1600,
    }).addTo(layer)
  }, [replayOpen, replayProgress, replayGeometry, mapReadyTick])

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

              <button
                type="button"
                disabled={sentinelIsPending}
                onClick={() => {
                  const next = !sentinelEnabled
                  setSentinelEnabled(next)
                  if (next) {
                    const bounds = mapRef.current?.getBounds() ?? NIGERIA_EEZ_BOUNDS
                    void sentinelMutationAsync({
                      payload: {
                        weather: false,
                        west: Number(bounds.getWest().toFixed(4)),
                        south: Number(bounds.getSouth().toFixed(4)),
                        east: Number(bounds.getEast().toFixed(4)),
                        north: Number(bounds.getNorth().toFixed(4)),
                      },
                    }).catch(() => {
                      // Toast handled by useMapSentinelMutation
                    })
                  }
                }}
                title="Search Copernicus Sentinel scenes for the current map view (research preview)"
                className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                  sentinelEnabled
                    ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-[var(--white)]'
                    : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--ink-600)] hover:bg-[var(--blue-50)]'
                }`}
              >
                {sentinelIsPending ? 'Searching…' : 'Sentinel'}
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
          <div className={`relative w-full ${isFullscreen ? 'min-h-[260px] flex-1' : 'h-[280px] sm:h-[360px] lg:h-[420px]'}`}>
            <div
              ref={mapContainerRef}
              data-lenis-prevent
              className="isolate z-0 h-full w-full overscroll-contain"
              aria-label="Interactive map of Nigerian waters showing maritime zones, ports, and flagged vessel events"
            />

            {/* Live Control-Room Vessel Replay HUD Overlay */}
            {replayOpen && replayGeometry && selectedEvent && (() => {
              const p = replayProgress
              const isDarkPhase = p >= PHASE_DARK_START && p < PHASE_REAPPEAR_START
              const isReappeared = p >= PHASE_REAPPEAR_START
              const darkFraction =
                p < PHASE_DARK_START
                  ? 0
                  : p >= PHASE_REAPPEAR_START
                    ? 1
                    : (p - PHASE_DARK_START) / (PHASE_REAPPEAR_START - PHASE_DARK_START)
              const elapsedDarkHours = darkFraction * replayGeometry.totalHours
              const liveUtcMs =
                p < PHASE_DARK_START
                  ? replayGeometry.startMs - (1 - p / PHASE_DARK_START) * 2 * 3600_000
                  : replayGeometry.startMs + darkFraction * (replayGeometry.endMs - replayGeometry.startMs)
              const liveUtcText = formatUtcTimestamp(new Date(liveUtcMs).toISOString())
              const vesselLabel =
                selectedVessel?.name ||
                `Vessel ${selectedVessel?.mmsi || selectedEvent.vesselIds[0]?.slice(0, 8) || 'Unknown'}`

              return (
                <div
                  onPointerDown={handleHudPointerDown}
                  onPointerMove={handleHudPointerMove}
                  onPointerUp={handleHudPointerUp}
                  onPointerCancel={handleHudPointerUp}
                  style={{
                    transform: `translate3d(${hudOffset.x}px, ${hudOffset.y}px, 0)`,
                  }}
                  title="Drag to move replay card"
                  className="absolute bottom-2 left-2 right-2 z-20 max-w-[540px] cursor-grab select-none touch-none rounded-[12px] border border-[var(--white)]/15 bg-[var(--navy-900)]/94 p-2.5 pt-1.5 text-[var(--white)] shadow-[var(--shadow-float)] backdrop-blur-md active:cursor-grabbing sm:bottom-3.5 sm:left-3.5 sm:right-auto sm:w-[min(520px,calc(100%-28px))] sm:p-3.5 sm:pt-2.5"
                >
                  {/* Drag grip handle + pinned top-right close button */}
                  <div className="mb-1.5 flex justify-center sm:mb-2" aria-hidden="true">
                    <span className="h-1 w-8 rounded-full bg-[var(--white)]/25 sm:w-9" />
                  </div>
                  <button
                    type="button"
                    onClick={closeReplay}
                    aria-label="Close vessel replay"
                    className="absolute right-2 top-2 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[var(--white)]/20 text-[var(--blue-100)] transition-colors hover:bg-[var(--white)]/15 hover:text-[var(--white)] sm:right-2.5 sm:top-2.5 sm:h-7 sm:w-7"
                  >
                    <Icon icon={ICONS.x} width={12} height={12} aria-hidden="true" />
                  </button>

                  {/* Row 1: Status pill + Vessel name + Live clock */}
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 pr-7 sm:pr-8">
                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.05em] sm:gap-1.5 sm:px-2.5 sm:text-[10.5px] ${
                          isDarkPhase
                            ? 'bg-[var(--event-ais-gap)] text-[var(--navy-900)]'
                            : isReappeared
                              ? 'bg-[var(--blue-600)] text-[var(--white)]'
                              : 'bg-[var(--success)] text-[var(--white)]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full bg-current ${
                            isDarkPhase && replayPlaying ? 'animate-ping' : ''
                          }`}
                        />
                        {isDarkPhase
                          ? replayGeometry.type === 'ais_gap'
                            ? 'No signal'
                            : 'Flagged'
                          : isReappeared
                            ? replayGeometry.type === 'ais_gap'
                              ? 'Reappeared'
                              : 'Complete'
                            : 'AIS active'}
                      </span>
                      <span className="truncate text-[11.5px] font-bold text-[var(--white)] sm:text-[12.5px]">
                        {vesselLabel}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                      <span className="font-mono text-[13px] font-extrabold text-[var(--event-ais-gap)] tabular-nums sm:text-[17px]">
                        {elapsedDarkHours.toFixed(1)} h
                      </span>
                      <span className="hidden font-mono text-[11px] text-[var(--blue-300)] tabular-nums sm:inline">
                        {replayGeometry.type === 'ais_gap' ? 'no signal' : 'duration'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDownloadReplayVideo()}
                        disabled={exportProgress !== null}
                        title="Download HD replay video"
                        aria-label="Download vessel replay video"
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-[var(--white)]/25 bg-[var(--white)]/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--white)]/20 disabled:cursor-wait disabled:opacity-70 sm:px-2.5 sm:py-1 sm:text-[11px]"
                      >
                        <Icon icon={ICONS.download} width={11} height={11} aria-hidden="true" />
                        <span className="sm:hidden">
                          {exportProgress !== null ? `${exportProgress}%` : 'Video'}
                        </span>
                        <span className="hidden sm:inline">
                          {exportProgress !== null ? `Exporting ${exportProgress}%` : 'Download video'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Row 2: Interactive timeline scrubber */}
                  <div className="mt-2 flex items-center gap-2 sm:mt-2.5 sm:gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (replayProgress >= 1) {
                          replayProgressRef.current = 0
                          setReplayProgress(0)
                          setReplayPlaying(true)
                        } else {
                          setReplayPlaying((v) => !v)
                        }
                      }}
                      aria-label={replayPlaying ? 'Pause replay' : 'Play replay'}
                      className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] text-[var(--white)] hover:bg-[var(--blue-500)] sm:h-7 sm:w-7"
                    >
                      <Icon
                        icon={replayPlaying ? ICONS.square : ICONS.play}
                        width={replayPlaying ? 9 : 11}
                        height={replayPlaying ? 9 : 11}
                        aria-hidden="true"
                      />
                    </button>

                    <input
                      type="range"
                      min={0}
                      max={1000}
                      value={Math.round(replayProgress * 1000)}
                      onChange={(e) => {
                        const val = Number(e.target.value) / 1000
                        replayProgressRef.current = val
                        setReplayProgress(val)
                        setReplayPlaying(false)
                      }}
                      aria-label="Vessel replay timeline"
                      className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[var(--event-ais-gap)]"
                    />

                    <span className="hidden font-mono text-[10.5px] text-[var(--blue-100)]/85 tabular-nums md:inline">
                      {liveUtcText}
                    </span>
                  </div>

                  {/* Row 3: Compact Pitch CTA row when vessel reappears */}
                  {isReappeared && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--white)]/12 pt-2 text-[10.5px] sm:mt-2.5 sm:gap-2 sm:pt-2.5 sm:text-[11.5px]">
                      <span className="text-[var(--blue-100)]">
                        {replayGeometry.type === 'ais_gap' && replayGeometry.gapNm !== null
                          ? `Dark ${replayGeometry.totalHours.toFixed(1)} h · ${replayGeometry.gapNm.toFixed(1)} NM away`
                          : `Flagged ${replayGeometry.totalHours.toFixed(1)} h · For review`}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={startReplay}
                          className="cursor-pointer rounded-full border border-[var(--white)]/25 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--white)] hover:bg-[var(--white)]/10 sm:px-3 sm:py-1 sm:text-[11px]"
                        >
                          Replay
                        </button>
                        {onGenerateBriefing && (
                          <button
                            type="button"
                            onClick={onGenerateBriefing}
                            disabled={briefingPending}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--blue-600)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--white)] hover:bg-[var(--blue-500)] disabled:opacity-60 sm:px-3 sm:py-1 sm:text-[11px]"
                          >
                            <Icon icon={ICONS.fileText} width={11} height={11} aria-hidden="true" />
                            <span className="sm:hidden">
                              {briefingPending ? '…' : 'Briefing'}
                            </span>
                            <span className="hidden sm:inline">
                              {briefingPending ? 'Generating…' : 'Generate briefing'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}
          </div>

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
                {replayGeometry && (
                  <button
                    type="button"
                    onClick={replayOpen ? closeReplay : startReplay}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      replayOpen
                        ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-[var(--white)]'
                        : 'border-[var(--blue-600)] bg-[var(--blue-600)] text-[var(--white)] hover:bg-[var(--navy-700)]'
                    }`}
                  >
                    <Icon
                      icon={replayOpen ? ICONS.square : ICONS.play}
                      width={replayOpen ? 10 : 12}
                      height={replayOpen ? 10 : 12}
                      aria-hidden="true"
                    />
                    {replayOpen ? 'Stop replay' : 'Replay journey'}
                  </button>
                )}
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
                {visibleEvents.length > 1 && (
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
                      ? `Show all (${visibleEvents.length})`
                      : selectedVesselEvents.length > 1
                        ? `Only this vessel (${selectedVesselEvents.length})`
                        : 'Only this vessel'}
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

            {/* Layer Provenance, Bounded AIS Estimate & Sentinel Research */}
            <div className="space-y-2 rounded-[10px] border border-[var(--blue-200)] bg-[var(--blue-50)]/60 p-3 text-[11.5px]">
              <p className="font-bold uppercase tracking-[0.08em] text-[var(--navy-700)]">
                Provenance &amp; Research
              </p>
              <p className="text-[var(--ink-600)]">
                <strong className="text-[var(--navy-900)]">AIS report:</strong> Reported vessel
                coordinates and UTC times from Global Fishing Watch.
              </p>
              <p className="text-[var(--ink-600)]">
                <strong className="text-[var(--navy-900)]">Estimated area:</strong>{' '}
                {selectedGapDistanceNm !== null &&
                typeof selectedEvent.durationHours === 'number' &&
                selectedEvent.durationHours > 0 &&
                selectedGapDistanceNm / selectedEvent.durationHours <= 25
                  ? `Reachable within ${formatNm(selectedEvent.durationHours * 14)} at 14 kn assumption (not an exact route).`
                  : 'No estimate'}
              </p>
              {sentinelEnabled && (
                <div className="border-t border-[var(--blue-200)] pt-2 text-[var(--ink-600)]">
                  <strong className="text-[var(--navy-900)]">Satellite (Sentinel):</strong>{' '}
                  {sentinelIsPending ? (
                    'Searching Copernicus catalogue…'
                  ) : sentinelData?.data?.scenes && sentinelData.data.scenes.length > 0 ? (
                    <span>
                      {sentinelData.data.scenes[0].sensor || 'Sentinel'} &middot;{' '}
                      {sentinelData.data.scenes[0].capturedAtUtc
                        ? formatUtcTimestamp(sentinelData.data.scenes[0].capturedAtUtc)
                        : 'Archived scene'}{' '}
                      (historical scene, not live; imagery alone cannot identify a vessel).
                    </span>
                  ) : (
                    'No matching image'
                  )}
                </div>
              )}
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
