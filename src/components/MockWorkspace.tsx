import { useEffect, useMemo, useState } from 'react'
import { Icon } from '@iconify/react'
import { LogoLockup, LogoMark } from '../assets/Logo'
import { ForReviewChip } from './ForReviewChip'
import { CitationChip } from './CitationChip'
import { EventMarkerIcon } from './EventMarkerIcon'
import { ICONS } from '../lib/icons'
import {
  NIGERIA_EEZ_COORDS,
  NIGERIA_INSHORE_ZONE_COORDS,
  NIGERIA_LAND_COORDS,
  NIGERIAN_PLACES,
  coordsToPath,
  projectCoord,
} from '../assets/nigeriaGeo'
import { EVENT_STYLES, type EventType } from '../lib/eventStyles'
import { formatDurationHours, formatUtcTimestamp } from '../lib/format'
import { UseGetLiveFeedQuery } from '../services/queries/ai'
import type { VesselDto } from '../services/types'
import { useLandingStore } from '../state/useLandingStore'

export interface MockEventRow {
  id: string
  type: EventType
  vessel: string
  mmsi: string
  flag: string
  startUtc: string
  duration: string
  distanceNm: number
  rule: string
  lon: number
  lat: number
  endLon?: number
  endLat?: number
}

export const MOCK_EVENTS: MockEventRow[] = [
  {
    id: 'R-014',
    type: 'ais_gap',
    vessel: 'MV LAGOS TRADER',
    mmsi: '657204810',
    flag: 'NGA',
    startUtc: '2026-10-14 02:15 UTC',
    duration: '14 h',
    distanceNm: 63,
    rule: 'Tracker off for 14 hours, starting 63 nautical miles offshore (rule: 12+ hours, 50+ NM offshore)',
    lon: 4.55,
    lat: 4.15,
    endLon: 5.42,
    endLat: 3.72,
  },
  {
    id: 'R-019',
    type: 'loitering',
    vessel: 'MT BONNY CREST',
    mmsi: '657819204',
    flag: 'LBR',
    startUtc: '2026-10-16 11:40 UTC',
    duration: '9.5 h',
    distanceNm: 38,
    rule: 'Drifting under 2 knots for 9.5 hours, 38 nautical miles offshore (rule: under 2 knots, 20+ NM)',
    lon: 6.55,
    lat: 3.45,
  },
  {
    id: 'R-023',
    type: 'encounter',
    vessel: 'MV ESCRAVOS STAR',
    mmsi: '636091422',
    flag: 'PAN',
    startUtc: '2026-10-19 18:05 UTC',
    duration: '3.2 h',
    distanceNm: 44,
    rule: 'Stayed within 500 m of another ship for 3.2 hours (rule: within 500 m for 2+ hours)',
    lon: 5.05,
    lat: 4.72,
  },
  {
    id: 'R-031',
    type: 'inshore_fishing',
    vessel: 'FV LEKKI HARVEST',
    mmsi: '657441098',
    flag: 'NGA',
    startUtc: '2026-10-21 05:30 UTC',
    duration: '4.1 h',
    distanceNm: 3,
    rule: 'Trawling spotted 3 nautical miles from shore (rule: inside 5 NM coastal zone, 1992 Regulations)',
    lon: 4.28,
    lat: 6.26,
  },
]

const KNOWN_TYPES = new Set<EventType>([
  'ais_gap',
  'loitering',
  'encounter',
  'inshore_fishing',
  'port_visit',
  'dark_vessel',
])

const DEMO_QUESTION = 'Which vessels switched off AIS inside our EEZ in the last 90 days?'

const KEY_PORTS = NIGERIAN_PLACES.filter((p) =>
  ['lagos', 'lekki', 'escravos', 'bonny', 'calabar'].some((k) => p.id.toLowerCase().includes(k)),
).slice(0, 5)

interface MockWorkspaceProps {
  /** Active step 0..4 driven by HowItWorks tabs */
  step: number
}

/**
 * Live motion-graphics showcase mirroring the real Poseidon /app workspace:
 * - Left collapsible navy sidebar with recent chats
 * - Top bar with Read Aloud indicator
 * - Step 0: Animated voice waveform + live typewriter question + answer reveal
 * - Step 2: Animated Nigerian waters map with directional ship icons, pulsing sonar ring,
 *           marching AIS-gap trajectory, auto-cycling vessel spotlight & synced Results table
 * - Step 3: Traceable Sources & Rules view
 * - Step 4: Animated cited A4 Briefing overlay
 */
export function MockWorkspace({ step }: MockWorkspaceProps) {
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const { liveFeedData } = UseGetLiveFeedQuery(true)

  const rows = useMemo<MockEventRow[]>(() => {
    const answer = liveFeedData?.data
    const apiEvents = answer?.events ?? []
    const apiVessels = answer?.vessels ?? []
    if (apiEvents.length === 0) return MOCK_EVENTS

    const vesselById = new Map<string, VesselDto>()
    for (const v of apiVessels) vesselById.set(v.id, v)

    const mapped: MockEventRow[] = []
    for (const ev of apiEvents.slice(0, 5)) {
      const lon = ev.position?.[0]
      const lat = ev.position?.[1]
      if (typeof lon !== 'number' || typeof lat !== 'number') continue
      const normType: EventType = KNOWN_TYPES.has(ev.type as EventType)
        ? (ev.type as EventType)
        : 'ais_gap'
      const vessel = ev.vesselIds?.[0] ? vesselById.get(ev.vesselIds[0]) : undefined
      mapped.push({
        id: ev.id.slice(0, 6).toUpperCase(),
        type: normType,
        vessel:
          vessel?.name ||
          (vessel?.mmsi ? `Vessel ${vessel.mmsi}` : `Vessel ${ev.id.slice(0, 6).toUpperCase()}`),
        mmsi: vessel?.mmsi || 'N/A',
        flag: vessel?.flag || 'NGA',
        startUtc: formatUtcTimestamp(ev.start),
        duration:
          typeof ev.durationHours === 'number' ? formatDurationHours(ev.durationHours) : '14 h',
        distanceNm:
          typeof ev.distanceFromShoreNm === 'number' ? Math.round(ev.distanceFromShoreNm) : 54,
        rule: `${ev.rule.label}: ${ev.rule.threshold}`,
        lon,
        lat,
        endLon: typeof ev.endPosition?.[0] === 'number' ? ev.endPosition[0] : undefined,
        endLat: typeof ev.endPosition?.[1] === 'number' ? ev.endPosition[1] : undefined,
      })
    }
    return mapped.length > 0 ? mapped : MOCK_EVENTS
  }, [liveFeedData])

  const [selectedIdx, setSelectedIdx] = useState(0)
  const [typedLen, setTypedLen] = useState(DEMO_QUESTION.length)
  const [userPinned, setUserPinned] = useState(false)

  // Auto-cycle selected vessel smoothly to demonstrate map <-> table <-> detail card sync
  useEffect(() => {
    if (reducedMotion || userPinned || rows.length <= 1) return
    const timer = window.setInterval(() => {
      setSelectedIdx((prev) => (prev + 1) % rows.length)
    }, 2800)
    return () => window.clearInterval(timer)
  }, [reducedMotion, userPinned, rows.length])

  // Live typewriter motion graphic when on Step 0 (Ask / Speak)
  useEffect(() => {
    if (step !== 0 || reducedMotion) {
      setTypedLen(DEMO_QUESTION.length)
      return
    }
    setTypedLen(0)
    const timer = window.setInterval(() => {
      setTypedLen((prev) => (prev >= DEMO_QUESTION.length ? prev : prev + 2))
    }, 45)
    return () => window.clearInterval(timer)
  }, [step, reducedMotion])

  const safeIdx = selectedIdx % rows.length
  const selectedRow = rows[safeIdx] ?? rows[0]

  const landPath = useMemo(() => coordsToPath(NIGERIA_LAND_COORDS, true, 540, 260), [])
  const eezPath = useMemo(() => coordsToPath(NIGERIA_EEZ_COORDS, false, 540, 260), [])
  const inshorePath = useMemo(() => coordsToPath(NIGERIA_INSHORE_ZONE_COORDS, true, 540, 260), [])

  const activeTab: 'map' | 'table' | 'sources' = step === 3 ? 'sources' : 'map'
  const showBriefing = step >= 4
  const totalResults = liveFeedData?.data?.rowCount ?? rows.length
  const summaryText =
    liveFeedData?.data?.summary ||
    `${rows.length} flagged vessel events across Nigeria's Exclusive Economic Zone with verified coordinates, rule thresholds, and Global Fishing Watch records.`

  return (
    <div
      onMouseEnter={() => setUserPinned(true)}
      onMouseLeave={() => setUserPinned(false)}
      className="relative flex min-h-[460px] overflow-hidden bg-[var(--blue-50)] text-left text-[var(--ink-900)] sm:min-h-[500px]"
    >
      {/* Left Real-App Navy Sidebar */}
      <aside className="hidden w-[200px] shrink-0 flex-col justify-between border-r border-[var(--white)]/12 bg-[var(--navy-900)] p-3 text-[var(--blue-100)] md:flex">
        <div>
          <div className="flex items-center justify-between px-1 py-1">
            <LogoLockup variant="dark" size={20} />
            <Icon icon={ICONS.x} width={15} height={15} className="text-[var(--blue-300)]" />
          </div>

          <div className="mt-4 space-y-1 text-[12px] font-semibold">
            <div className="flex items-center gap-2 rounded-lg bg-[var(--white)]/12 px-2.5 py-2 text-[var(--white)]">
              <Icon icon={ICONS.search} width={14} height={14} />
              <span>New chat</span>
            </div>
            <div
              className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 ${
                activeTab === 'map'
                  ? 'bg-[var(--blue-600)] text-[var(--white)]'
                  : 'text-[var(--blue-100)]/80'
              }`}
            >
              <Icon icon={ICONS.mapPin} width={14} height={14} />
              <span>Map view</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[var(--blue-100)]/80">
              <Icon icon={ICONS.ship} width={14} height={14} />
              <span>Vessel results</span>
            </div>
            <div
              className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 ${
                activeTab === 'sources'
                  ? 'bg-[var(--blue-600)] text-[var(--white)]'
                  : 'text-[var(--blue-100)]/80'
              }`}
            >
              <Icon icon={ICONS.database} width={14} height={14} />
              <span>Sources &amp; rules</span>
            </div>
          </div>

          <div className="mt-5 px-1">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--blue-300)]/70">
              <span>Recent chats</span>
              <span className="font-semibold normal-case tracking-normal">Clear all</span>
            </div>
            <div className="mt-2 space-y-1 text-[11.5px]">
              <div className="truncate rounded-lg bg-[var(--blue-600)] px-2.5 py-1.5 font-medium text-[var(--white)]">
                AIS gaps inside Nigerian EEZ…
              </div>
              <div className="truncate rounded-lg px-2.5 py-1.5 text-[var(--blue-100)]/70">
                Trawlers within 5 NM in Oct…
              </div>
              <div className="truncate rounded-lg px-2.5 py-1.5 text-[var(--blue-100)]/70">
                Vessels meeting off Bonny…
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-[var(--white)]/12 pt-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--blue-600)] text-[10px] font-extrabold text-[var(--white)]">
            PO
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-bold text-[var(--white)]">Open Access</p>
            <p className="truncate font-mono text-[10px] text-[var(--blue-300)]">All times UTC</p>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Real-App Top Nav Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--blue-200)] bg-[var(--white)] px-2.5 py-2 sm:px-3.5 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] sm:hidden">
              <LogoMark size={13} variant="blue" />
            </span>
            <span className="text-[13px] font-bold text-[var(--navy-900)] sm:text-[13.5px]">
              Poseidon
            </span>
            <span className="truncate rounded-full bg-[var(--blue-100)] px-2 py-0.5 text-[10px] font-semibold text-[var(--navy-700)] sm:text-[11px]">
              Nigerian Waters
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[var(--blue-600)] bg-[var(--blue-600)] px-2 py-1 text-[10.5px] font-semibold text-[var(--white)] sm:gap-1.5 sm:px-2.5 sm:text-[11px]">
              <Icon icon={ICONS.volume2} width={12} height={12} />
              <span>Read aloud</span>
              {/* Live animated voice equalizer bars */}
              <span className="inline-flex h-2.5 items-end gap-[2px] sm:h-3" aria-hidden="true">
                <span className="h-1.5 w-[2px] animate-pulse rounded-full bg-[var(--white)] sm:h-2" />
                <span className="h-2.5 w-[2px] animate-bounce rounded-full bg-[var(--white)] sm:h-3" />
                <span className="h-1 w-[2px] animate-pulse rounded-full bg-[var(--white)] sm:h-1.5" />
              </span>
            </span>
            <span className="hidden rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-2.5 py-1 text-[11px] font-semibold text-[var(--navy-700)] sm:inline-flex">
              New chat
            </span>
          </div>
        </div>

        {/* Thread Body */}
        <div className="flex-1 space-y-2.5 p-2.5 sm:space-y-3.5 sm:p-4">
          {/* User Question Bubble */}
          <div className="flex justify-end">
            <div className="max-w-[92%] rounded-[14px] rounded-tr-[4px] bg-[var(--navy-900)] px-3 py-2 text-[11.5px] leading-snug font-medium text-[var(--white)] shadow-xs sm:max-w-lg sm:rounded-[16px] sm:rounded-tr-[5px] sm:px-3.5 sm:text-[12.5px]">
              {step === 0 ? (
                <span>
                  {DEMO_QUESTION.slice(0, typedLen)}
                  {typedLen < DEMO_QUESTION.length && (
                    <span className="ml-0.5 inline-block h-3.5 w-[2px] animate-pulse bg-[var(--blue-300)] align-middle" />
                  )}
                </span>
              ) : (
                DEMO_QUESTION
              )}
            </div>
          </div>

          {/* Poseidon Answer Card */}
          <div className="flex items-start gap-2 sm:gap-2.5">
            <span className="mt-0.5 hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--white)] sm:inline-flex">
              <LogoMark size={17} variant="blue" />
            </span>

            <div className="min-w-0 flex-1 space-y-2 sm:space-y-2.5">
              {/* Answer Header */}
              <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-[var(--blue-200)] bg-[var(--blue-100)] px-2 py-0.5 text-[10px] font-semibold text-[var(--navy-700)] sm:px-2.5 sm:text-[11px]">
                    AIS gap, Nigeria EEZ
                  </span>
                  <span className="font-mono text-[10.5px] text-[var(--ink-500)] tabular-nums sm:text-[11px]">
                    {totalResults} results
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--navy-700)] sm:px-2.5 sm:py-1 sm:text-[11px]">
                    <Icon icon={ICONS.volume2} width={11} height={11} />
                    Explain all
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-[var(--white)] transition-transform sm:px-2.5 sm:py-1 sm:text-[11px] ${
                      showBriefing
                        ? 'scale-105 bg-[var(--navy-900)] ring-2 ring-[var(--blue-500)]/40'
                        : 'bg-[var(--blue-600)]'
                    }`}
                  >
                    <Icon icon={ICONS.fileText} width={11} height={11} />
                    <span>
                      <span className="hidden sm:inline">Generate </span>Briefing
                    </span>
                  </span>
                </div>
              </div>

              <p className="text-[11.5px] leading-relaxed text-[var(--ink-900)] sm:text-[12.5px]">
                {summaryText}
              </p>

              {/* Main Tabbed Workspace Card */}
              <div className="rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] p-2 shadow-[var(--shadow-card)] sm:p-3">
                {/* Tabs Row */}
                <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-[var(--blue-200)] pb-2 sm:mb-3">
                  <div className="grid w-full grid-cols-3 gap-1 text-[10.5px] font-semibold sm:flex sm:w-auto sm:items-center sm:gap-1.5 sm:text-[11.5px]">
                    <span
                      className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-1 sm:px-2.5 ${
                        activeTab === 'map'
                          ? 'border border-[var(--blue-200)] bg-[var(--blue-100)] text-[var(--navy-900)]'
                          : 'text-[var(--ink-600)]'
                      }`}
                    >
                      <Icon icon={ICONS.mapPin} width={11} height={11} className="shrink-0" />
                      <span>
                        Map<span className="hidden sm:inline"> view</span>
                      </span>
                    </span>
                    <span className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[var(--ink-600)] sm:px-2.5">
                      <Icon icon={ICONS.ship} width={11} height={11} className="shrink-0" />
                      <span>Results ({rows.length})</span>
                    </span>
                    <span
                      className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-1 sm:px-2.5 ${
                        activeTab === 'sources'
                          ? 'border border-[var(--blue-200)] bg-[var(--blue-100)] text-[var(--navy-900)]'
                          : 'text-[var(--ink-600)]'
                      }`}
                    >
                      <Icon icon={ICONS.database} width={11} height={11} className="shrink-0" />
                      <span>
                        Sources<span className="hidden sm:inline"> &amp; rules</span>
                      </span>
                    </span>
                  </div>

                  <span className="hidden shrink-0 items-center gap-1 rounded-full border border-[var(--blue-200)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--navy-700)] sm:inline-flex">
                    <Icon icon={ICONS.volume2} width={11} height={11} />
                    {activeTab === 'sources' ? 'Explain sources' : 'Explain map'}
                  </span>
                </div>

                {activeTab === 'sources' ? (
                  /* Animated Sources & Rules View (Step 3) */
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-[10px] border border-[var(--blue-200)] bg-[var(--blue-50)]/60 p-3">
                      <p className="text-[12px] font-bold text-[var(--navy-900)]">
                        Dataset &amp; licence
                      </p>
                      <p className="mt-1 text-[12px] text-[var(--ink-600)]">
                        <strong className="text-[var(--ink-900)]">Global Fishing Watch</strong> (CC
                        BY-NC 4.0)
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] text-[var(--ink-500)]">
                        Vessel AIS tracks &middot; Marine Regions EEZ v12 &middot; All times UTC
                      </p>
                    </div>
                    <div className="space-y-1.5 rounded-[10px] border border-[var(--blue-200)] bg-[var(--blue-50)]/60 p-3">
                      <p className="text-[12px] font-bold text-[var(--navy-900)]">
                        Published rules applied (2)
                      </p>
                      <div className="flex items-start gap-1.5 text-[11.5px] text-[var(--ink-600)]">
                        <Icon
                          icon={ICONS.check}
                          width={14}
                          height={14}
                          className="mt-0.5 shrink-0 text-[var(--success)]"
                        />
                        <span>
                          <strong className="text-[var(--navy-900)]">AIS gap:</strong> 12+ hours,
                          50+ NM offshore (GFW standard)
                        </span>
                      </div>
                      <div className="flex items-start gap-1.5 text-[11.5px] text-[var(--ink-600)]">
                        <Icon
                          icon={ICONS.check}
                          width={14}
                          height={14}
                          className="mt-0.5 shrink-0 text-[var(--success)]"
                        />
                        <span>
                          <strong className="text-[var(--navy-900)]">Inshore 5 NM:</strong> Sea
                          Fisheries (Fishing) Regulations 1992
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Animated Control-Room Map + Synced Vessel Card + Results Table */
                  <div className="space-y-2.5 sm:space-y-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-12">
                      {/* Animated Map Canvas */}
                      <div className="overflow-hidden rounded-[10px] border border-[var(--blue-200)] bg-[var(--map-ocean)] lg:col-span-8">
                        <div className="flex items-center justify-between gap-1.5 border-b border-[var(--blue-200)] bg-[var(--white)] px-2 py-1.5 text-[10px] sm:px-2.5 sm:text-[10.5px]">
                          <span className="truncate font-bold text-[var(--navy-900)]">
                            Nigerian Waters<span className="hidden sm:inline"> Map</span> ({rows.length}
                            <span className="hidden sm:inline"> flagged</span>)
                          </span>
                          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                            <span className="rounded bg-[var(--blue-100)] px-1.5 py-0.5 font-semibold text-[var(--navy-900)]">
                              Map
                            </span>
                            <span className="hidden rounded px-1.5 py-0.5 text-[var(--ink-500)] sm:inline">
                              Ocean
                            </span>
                            <span className="rounded px-1.5 py-0.5 text-[var(--ink-500)]">
                              Satellite
                            </span>
                            <span className="ml-0.5 inline-flex items-center rounded border border-[var(--blue-200)] px-1 py-0.5 text-[var(--navy-700)] sm:ml-1">
                              <Icon icon={ICONS.maximize2} width={10} height={10} />
                            </span>
                          </div>
                        </div>

                        <svg
                          viewBox="0 0 540 260"
                          className="h-[175px] w-full sm:h-[220px]"
                          role="img"
                          aria-label="Animated preview of Poseidon Nigerian waters map"
                        >
                          {/* Subtle bathymetry grid */}
                          <line x1="0" y1="90" x2="540" y2="90" stroke="#CBD5E1" strokeWidth="0.5" strokeDasharray="3 5" opacity="0.5" />
                          <line x1="0" y1="175" x2="540" y2="175" stroke="#CBD5E1" strokeWidth="0.5" strokeDasharray="3 5" opacity="0.5" />
                          <line x1="180" y1="0" x2="180" y2="260" stroke="#CBD5E1" strokeWidth="0.5" strokeDasharray="3 5" opacity="0.5" />
                          <line x1="360" y1="0" x2="360" y2="260" stroke="#CBD5E1" strokeWidth="0.5" strokeDasharray="3 5" opacity="0.5" />

                          {/* Nigerian landmass */}
                          <path
                            d={landPath}
                            fill="#F1F5F9"
                            stroke="#94A3B8"
                            strokeWidth="1.4"
                          />

                          {/* 5 NM Inshore coastal zone */}
                          <path
                            d={inshorePath}
                            fill="rgba(229, 72, 77, 0.14)"
                            stroke="#E5484D"
                            strokeWidth="1.2"
                            strokeDasharray="4 3"
                          />

                          {/* Indicative EEZ boundary */}
                          <path
                            d={eezPath}
                            fill="rgba(29, 111, 214, 0.04)"
                            stroke="#0A3D7A"
                            strokeWidth="1.6"
                            strokeDasharray="6 4"
                          />

                          {/* Key Nigerian ports */}
                          {KEY_PORTS.map((port) => {
                            const [px, py] = projectCoord(port.lon, port.lat, 540, 260)
                            return (
                              <g key={port.id}>
                                <circle
                                  cx={px}
                                  cy={py}
                                  r="3.2"
                                  fill="#0A3D7A"
                                  stroke="#ffffff"
                                  strokeWidth="1.3"
                                />
                                <text
                                  x={px + 5}
                                  y={py - 4}
                                  fontSize="8.5"
                                  fontWeight="700"
                                  fill="#334155"
                                >
                                  {port.name.split(' ')[0]}
                                </text>
                              </g>
                            )
                          })}

                          {/* Animated Ship Markers & Spotlighted Trajectories */}
                          {rows.map((ev, idx) => {
                            const [cx, cy] = projectCoord(ev.lon, ev.lat, 540, 260)
                            const isSelected = idx === safeIdx
                            const color = EVENT_STYLES[ev.type].colour
                            const hasEnd =
                              typeof ev.endLon === 'number' && typeof ev.endLat === 'number'
                            const [ex, ey] = hasEnd
                              ? projectCoord(ev.endLon as number, ev.endLat as number, 540, 260)
                              : [cx, cy]
                            const angleDeg = hasEnd
                              ? (Math.atan2(ey - cy, ex - cx) * 180) / Math.PI
                              : 0

                            return (
                              <g
                                key={ev.id}
                                onClick={() => {
                                  setUserPinned(true)
                                  setSelectedIdx(idx)
                                }}
                                className="cursor-pointer"
                                opacity={isSelected ? 1 : 0.65}
                              >
                                {hasEnd && (
                                  <>
                                    {isSelected && (
                                      <line
                                        x1={cx}
                                        y1={cy}
                                        x2={ex}
                                        y2={ey}
                                        stroke="#ffffff"
                                        strokeWidth="4.5"
                                        opacity="0.85"
                                      />
                                    )}
                                    <line
                                      x1={cx}
                                      y1={cy}
                                      x2={ex}
                                      y2={ey}
                                      stroke={color}
                                      strokeWidth={isSelected ? 2.4 : 1.4}
                                      strokeDasharray="6 4"
                                      className={isSelected ? 'animate-dash-march' : ''}
                                    />
                                    <circle
                                      cx={ex}
                                      cy={ey}
                                      r={isSelected ? 4 : 2.5}
                                      fill={color}
                                      stroke="#ffffff"
                                      strokeWidth="1.2"
                                    />
                                  </>
                                )}

                                {/* Pulsing sonar halo around selected ship */}
                                {isSelected && (
                                  <>
                                    <circle
                                      cx={cx}
                                      cy={cy}
                                      r="16"
                                      fill="rgba(43, 134, 246, 0.22)"
                                      className="motion-safe:animate-ping"
                                      style={{ transformOrigin: `${cx}px ${cy}px` }}
                                    />
                                    <circle
                                      cx={cx}
                                      cy={cy}
                                      r="13"
                                      fill="rgba(43, 134, 246, 0.18)"
                                      stroke="#2B86F6"
                                      strokeWidth="1.4"
                                    />
                                  </>
                                )}

                                {/* Directional Ship Badge */}
                                <circle
                                  cx={cx}
                                  cy={cy}
                                  r={isSelected ? 9.5 : 7.5}
                                  fill={ev.type === 'ais_gap' ? '#ffffff' : color}
                                  stroke={ev.type === 'ais_gap' ? color : '#ffffff'}
                                  strokeWidth="2"
                                />
                                <g transform={`translate(${cx}, ${cy}) rotate(${angleDeg}) scale(${isSelected ? 0.85 : 0.68})`}>
                                  <path
                                    d="M-5.5,-2.6 L1.5,-2.6 L6,0 L1.5,2.6 L-5.5,2.6 Z"
                                    fill={ev.type === 'ais_gap' ? color : '#ffffff'}
                                  />
                                </g>
                              </g>
                            )
                          })}
                        </svg>
                      </div>

                      {/* Synced Vessel Identity & Trajectory Card */}
                      <div className="flex flex-col justify-between rounded-[10px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 p-2.5 sm:p-3 lg:col-span-4">
                        <div className="space-y-1.5 sm:space-y-2">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-bold text-[var(--navy-700)] sm:text-[11px]">
                              <EventMarkerIcon type={selectedRow.type} size={13} />
                              {selectedRow.id}
                            </span>
                            <ForReviewChip />
                          </div>

                          <div>
                            <p className="truncate text-[12.5px] font-extrabold text-[var(--navy-900)] sm:text-[13px]">
                              {selectedRow.vessel}
                            </p>
                            <p className="font-mono text-[10px] text-[var(--ink-500)] sm:text-[10.5px]">
                              MMSI {selectedRow.mmsi} &middot; {selectedRow.flag}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[var(--white)] p-2 text-[11px]">
                            <div>
                              <span className="text-[10px] text-[var(--ink-500)]">Duration</span>
                              <p className="font-bold text-[var(--navy-900)] tabular-nums">
                                {selectedRow.duration}
                              </p>
                            </div>
                            <div>
                              <span className="text-[10px] text-[var(--ink-500)]">Offshore</span>
                              <p className="font-bold text-[var(--navy-900)] tabular-nums">
                                {selectedRow.distanceNm} NM
                              </p>
                            </div>
                          </div>

                          <p className="text-[10.5px] leading-snug text-[var(--ink-600)] sm:text-[11px]">
                            {selectedRow.rule}
                          </p>
                        </div>

                        <p className="mt-1.5 font-mono text-[10px] text-[var(--ink-500)] tabular-nums sm:mt-2">
                          {selectedRow.startUtc}
                        </p>
                      </div>
                    </div>

                    {/* Synced Compact Results List (Mobile Cards) */}
                    <div className="space-y-1.5 sm:hidden">
                      {rows.slice(0, 3).map((row, idx) => {
                        const active = idx === safeIdx
                        return (
                          <button
                            key={row.id}
                            type="button"
                            onClick={() => {
                              setUserPinned(true)
                              setSelectedIdx(idx)
                            }}
                            className={`w-full rounded-[9px] border px-2.5 py-2 text-left transition-colors ${
                              active
                                ? 'border-[var(--blue-500)] bg-[var(--blue-100)]/75'
                                : 'border-[var(--blue-200)] bg-[var(--white)] hover:bg-[var(--blue-50)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex min-w-0 items-center gap-1.5 text-[11.5px] font-bold text-[var(--navy-900)]">
                                <EventMarkerIcon type={row.type} size={12} />
                                <span className="truncate">{row.vessel}</span>
                              </span>
                              <ForReviewChip />
                            </div>
                            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] text-[var(--ink-600)] tabular-nums">
                              <span className="font-semibold text-[var(--navy-700)]">
                                {EVENT_STYLES[row.type].label} &middot; {row.distanceNm} NM
                              </span>
                              <span className="font-mono text-[var(--ink-500)]">{row.startUtc}</span>
                            </div>
                          </button>
                        )
                      })}
                    </div>

                    {/* Synced Compact Results Table (sm+) */}
                    <div className="hidden overflow-x-auto rounded-[10px] border border-[var(--blue-200)] sm:block">
                      <table className="w-full min-w-[440px] border-collapse text-left text-[11.5px] tabular-nums">
                        <thead className="bg-[var(--blue-100)] text-[10.5px] font-bold text-[var(--navy-700)]">
                          <tr>
                            <th className="px-2.5 py-1.5">Pattern</th>
                            <th className="px-2.5 py-1.5">Vessel</th>
                            <th className="px-2.5 py-1.5">Start (UTC)</th>
                            <th className="px-2.5 py-1.5">Offshore</th>
                            <th className="px-2.5 py-1.5">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.slice(0, 3).map((row, idx) => {
                            const active = idx === safeIdx
                            return (
                              <tr
                                key={row.id}
                                onClick={() => {
                                  setUserPinned(true)
                                  setSelectedIdx(idx)
                                }}
                                className={`cursor-pointer border-t border-[var(--blue-200)] transition-colors ${
                                  active
                                    ? 'border-l-4 border-l-[var(--blue-500)] bg-[var(--blue-100)]/80'
                                    : 'bg-[var(--white)] hover:bg-[var(--blue-50)]'
                                }`}
                              >
                                <td className="px-2.5 py-1.5 font-semibold text-[var(--navy-900)]">
                                  <span className="inline-flex items-center gap-1.5">
                                    <EventMarkerIcon type={row.type} size={13} />
                                    {EVENT_STYLES[row.type].label}
                                  </span>
                                </td>
                                <td className="px-2.5 py-1.5 font-semibold text-[var(--ink-900)]">
                                  {row.vessel}
                                </td>
                                <td className="px-2.5 py-1.5 font-mono text-[10.5px] text-[var(--ink-600)]">
                                  {row.startUtc}
                                </td>
                                <td className="px-2.5 py-1.5">{row.distanceNm} NM</td>
                                <td className="px-2.5 py-1.5">
                                  <ForReviewChip />
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Real-App Bottom Voice + Text Composer */}
        <div className="border-t border-[var(--blue-200)] bg-[var(--white)] px-2.5 py-2 sm:px-3.5 sm:py-2.5">
          <div className="flex items-center gap-1.5 rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)]/60 py-1 pl-3 pr-1 sm:gap-2 sm:py-1.5 sm:pl-4 sm:pr-1.5">
            <span className="min-w-0 flex-1 truncate text-[11px] text-[var(--ink-500)] sm:text-[12px]">
              {step === 0
                ? 'Listening… speak a question or say "Zoom to Bonny"'
                : 'Ask a follow-up question or tap the mic to speak…'}
            </span>
            <span
              className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-[10.5px] font-semibold sm:h-7 sm:px-2.5 sm:text-[11px] ${
                step === 0
                  ? 'animate-pulse bg-[var(--danger)] text-[var(--white)]'
                  : 'border border-[var(--blue-200)] bg-[var(--white)] text-[var(--navy-700)]'
              }`}
            >
              <Icon icon={ICONS.mic} width={12} height={12} />
              {step === 0 && <span className="font-mono">0:04</span>}
            </span>
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--blue-600)] text-[var(--white)] sm:h-7 sm:w-7">
              <Icon icon={ICONS.arrowRight} width={12} height={12} />
            </span>
          </div>
        </div>
      </div>

      {/* Step 4: Animated Cited Briefing Overlay */}
      {showBriefing && (
        <div className="animate-toast-enter absolute inset-x-2.5 bottom-12 z-20 rounded-[13px] border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-float)] sm:inset-x-auto sm:right-4 sm:top-16 sm:bottom-auto sm:w-[340px] sm:rounded-[14px]">
          <div className="flex items-center justify-between gap-2 rounded-t-[12px] bg-[var(--navy-900)] px-3 py-2 text-[var(--white)] sm:rounded-t-[13px] sm:px-3.5 sm:py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--blue-300)] sm:text-[11px]">
                Cited briefing
              </p>
              <p className="truncate text-[12px] font-extrabold sm:text-[12.5px]">
                Nigerian EEZ Activity
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[var(--blue-600)] px-2 py-1 text-[10px] font-semibold text-[var(--white)] sm:px-2.5 sm:text-[10.5px]">
              <Icon icon={ICONS.download} width={11} height={11} />
              Save PDF
            </span>
          </div>
          <div className="space-y-1.5 p-2.5 text-[11px] leading-relaxed text-[var(--ink-900)] sm:space-y-2 sm:p-3.5 sm:text-[12px]">
            <p className="rounded-lg bg-[var(--blue-50)] p-2 sm:p-2.5">
              {rows[0]?.vessel} switched off its tracker {rows[0]?.distanceNm} NM offshore for{' '}
              {rows[0]?.duration}{' '}
              <CitationChip
                rowId={rows[0]?.id ?? 'R-014'}
                active={safeIdx === 0}
                onSelect={() => {
                  setUserPinned(true)
                  setSelectedIdx(0)
                }}
              />
            </p>
            {rows[1] && (
              <p className="rounded-lg bg-[var(--blue-50)] p-2 sm:p-2.5">
                {rows[1].vessel} flagged {rows[1].distanceNm} NM offshore ({rows[1].duration}){' '}
                <CitationChip
                  rowId={rows[1].id}
                  active={safeIdx === 1}
                  onSelect={() => {
                    setUserPinned(true)
                    setSelectedIdx(1)
                  }}
                />
              </p>
            )}
            <p className="font-mono text-[9.5px] text-[var(--ink-500)] sm:text-[10px]">
              Source: Global Fishing Watch (CC BY-NC 4.0) &middot; All times UTC
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
