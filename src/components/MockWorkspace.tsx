import { useState } from 'react'
import { Icon } from '@iconify/react'
import { LogoLockup } from '../assets/Logo'
import { ForReviewChip } from './ForReviewChip'
import { CitationChip } from './CitationChip'
import { EventMarkerIcon } from './EventMarkerIcon'
import { ICONS } from '../lib/icons'
import {
  NIGERIA_EEZ_COORDS,
  NIGERIA_INSHORE_ZONE_COORDS,
  NIGERIA_LAND_COORDS,
  coordsToPath,
  projectCoord,
} from '../assets/nigeriaGeo'
import { EVENT_STYLES, type EventType } from '../lib/eventStyles'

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

interface MockWorkspaceProps {
  /** Active step 0..4 driven by pinned scroll or manual click */
  step: number
}

/**
 * Stylized Poseidon Workspace Mock matching the Blueprint layout:
 * - 56px navy-900 top bar with logo, dataset pill, connection pill, Generate briefing CTA
 * - Left Ask panel with typed question + tool chip
 * - Centre offline Nigerian EEZ map with dashed EEZ, 5 NM inshore zone, and geometric event markers
 * - Bottom dock with Results table & Sources accordion
 * - Right event detail drawer & Briefing overlay
 */
export function MockWorkspace({ step }: MockWorkspaceProps) {
  const [selectedId, setSelectedId] = useState<string>('R-014')

  const landPath = coordsToPath(NIGERIA_LAND_COORDS, true, 520, 260)
  const eezPath = coordsToPath(NIGERIA_EEZ_COORDS, false, 520, 260)
  const inshorePath = coordsToPath(NIGERIA_INSHORE_ZONE_COORDS, true, 520, 260)

  const activeDockTab: 'results' | 'sources' = step === 3 ? 'sources' : 'results'
  const showMapLayers = step >= 1
  const showSelectionLink = step >= 2
  const showBriefing = step >= 4
  const selectedRow = MOCK_EVENTS.find((r) => r.id === selectedId) ?? MOCK_EVENTS[0]

  return (
    <div className="overflow-hidden rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-float)]">
      {/* Responsive Navy-900 Top Bar */}
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 bg-[var(--navy-900)] px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-3">
          <LogoLockup variant="dark" size={24} />
          <span className="hidden rounded-full bg-[var(--navy-700)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--blue-100)] sm:inline-flex">
            GFW + Marine Regions • Last 90 days
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--warning-bg)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--warning-fg)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--warning-fg)]" aria-hidden="true" />
            Works offline
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-all duration-200 ${
              showBriefing
                ? 'bg-[var(--blue-500)] text-[var(--navy-900)] ring-2 ring-[var(--blue-300)]'
                : 'bg-[var(--blue-600)] text-[var(--white)]'
            }`}
          >
            <Icon icon={ICONS.fileText} width={14} height={14} aria-hidden="true" />
            Generate briefing
          </span>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Ask Panel */}
        <div className="flex flex-col justify-between border-b border-[var(--blue-200)] bg-[var(--blue-50)] p-3.5 lg:col-span-4 lg:border-b-0 lg:border-r">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="section-label">Ask Panel</span>
              <span className="font-mono text-[12px] text-[var(--ink-500)]">UTC</span>
            </div>

            {/* Analyst Question Bubble */}
            <div className="rounded-[10px] border border-[var(--blue-200)] bg-[var(--blue-100)] p-3">
              <p className="text-[13px] font-semibold text-[var(--navy-900)]">
                Which ships turned off their tracker in Nigerian waters in the last 90 days?
              </p>
            </div>

            {/* Assistant Answer Bubble with Tool Chip */}
            <div className="rounded-[10px] border border-[var(--blue-200)] bg-[var(--white)] p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--blue-200)] bg-[var(--blue-100)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--navy-700)]">
                  Tracker off · Nigerian waters · 90 days
                </span>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-600)]">
                Found <strong className="text-[var(--ink-900)]">4 ships worth a closer look</strong> in Nigerian waters between Aug and Oct 2026 (UTC).
              </p>
              <p className="mt-2 text-[12px] text-[var(--ink-500)]">
                Small boats under 15 m and canoes without trackers are not visible.
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-[10px] border border-[var(--blue-200)] bg-[var(--white)] px-3 py-2 text-[12px] text-[var(--ink-500)]">
            <Icon icon={ICONS.search} width={14} height={14} aria-hidden="true" />
            <span>Ask a follow-up question...</span>
          </div>
        </div>

        {/* Centre Map + Right Detail Drawer + Bottom Dock */}
        <div className="flex flex-col lg:col-span-8">
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Map Canvas (Offline Natural Earth SVG) */}
            <div className="relative bg-[var(--map-ocean)] p-3 md:col-span-8">
              <svg
                viewBox="0 0 520 260"
                className="h-[210px] w-full rounded-[8px] border border-[var(--blue-200)] bg-[var(--map-ocean)]"
                role="img"
                aria-label="Illustrative Nigerian EEZ chart showing flagged maritime events"
              >
                {/* Landmass */}
                <path
                  d={landPath}
                  fill="var(--map-land)"
                  stroke="var(--map-coastline)"
                  strokeWidth="1.5"
                />

                {/* 5 NM inshore zone (Sea Fisheries Regulations 1992) */}
                <path
                  d={inshorePath}
                  fill="var(--zone-inshore-fill)"
                  stroke="var(--zone-inshore)"
                  strokeWidth="1.2"
                  strokeDasharray="4 3"
                  style={{
                    opacity: showMapLayers ? 1 : 0,
                    transition: 'opacity 300ms ease',
                  }}
                />

                {/* Indicative EEZ boundary */}
                <path
                  d={eezPath}
                  fill="none"
                  stroke="var(--navy-700)"
                  strokeWidth="1.8"
                  strokeDasharray="6 4"
                  style={{
                    opacity: showMapLayers ? 1 : 0,
                    transition: 'opacity 350ms ease',
                  }}
                />

                {/* Event Markers + AIS Gap Dashed Line */}
                {showMapLayers &&
                  MOCK_EVENTS.map((ev) => {
                    const [cx, cy] = projectCoord(ev.lon, ev.lat, 520, 260)
                    const isSelected = showSelectionLink && selectedId === ev.id
                    const color = EVENT_STYLES[ev.type].cssVar

                    return (
                      <g
                        key={ev.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedId(ev.id)}
                      >
                        {ev.type === 'ais_gap' && ev.endLon !== undefined && ev.endLat !== undefined && (
                          <line
                            x1={cx}
                            y1={cy}
                            x2={projectCoord(ev.endLon, ev.endLat, 520, 260)[0]}
                            y2={projectCoord(ev.endLon, ev.endLat, 520, 260)[1]}
                            stroke={color}
                            strokeWidth="2"
                            strokeDasharray="4 3"
                            className="animate-dash-march"
                          />
                        )}

                        {/* Selection halo (blue-500 + white ring) */}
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

                        {ev.type === 'ais_gap' && (
                          <circle
                            cx={cx}
                            cy={cy}
                            r="5.5"
                            fill="var(--white)"
                            stroke={color}
                            strokeWidth="2.5"
                          />
                        )}
                        {ev.type === 'loitering' && (
                          <polygon
                            points={`${cx},${cy - 6} ${cx + 6},${cy} ${cx},${cy + 6} ${cx - 6},${cy}`}
                            fill={color}
                          />
                        )}
                        {ev.type === 'encounter' && (
                          <>
                            <line x1={cx - 5} y1={cy} x2={cx + 5} y2={cy} stroke={color} strokeWidth="2" />
                            <circle cx={cx - 5} cy={cy} r="3.5" fill={color} />
                            <circle cx={cx + 5} cy={cy} r="3.5" fill={color} />
                          </>
                        )}
                        {ev.type === 'inshore_fishing' && (
                          <polygon
                            points={`${cx},${cy - 6} ${cx + 6},${cy + 5} ${cx - 6},${cy + 5}`}
                            fill={color}
                          />
                        )}
                      </g>
                    )
                  })}
              </svg>

              <p className="mt-1.5 text-[12px] text-[var(--ink-500)]">
                EEZ boundary is indicative, not a legal boundary. Click any marker or table row to sync.
              </p>
            </div>

            {/* Right Event Detail Drawer (or Briefing Card on Step 4) */}
            <div className="border-t border-[var(--blue-200)] bg-[var(--white)] p-3 md:col-span-4 md:border-l md:border-t-0">
              {showBriefing ? (
                <div className="space-y-2.5">
                  <div className="rounded-[8px] bg-[var(--navy-900)] px-3 py-2 text-[var(--white)]">
                    <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--blue-300)]">
                      Summary Briefing
                    </p>
                    <p className="text-[13px] font-bold">Nigerian Waters Review</p>
                  </div>
                  <p className="text-[12px] leading-relaxed text-[var(--ink-900)]">
                    MV LAGOS TRADER had its tracker off for 14 hours starting 63 NM offshore
                    <CitationChip
                      rowId="R-014"
                      active={selectedId === 'R-014'}
                      onSelect={setSelectedId}
                    />
                    .
                  </p>
                  <p className="text-[12px] leading-relaxed text-[var(--ink-900)]">
                    FV LEKKI HARVEST showed trawling activity 3 NM from the coast
                    <CitationChip
                      rowId="R-031"
                      active={selectedId === 'R-031'}
                      onSelect={setSelectedId}
                    />
                    .
                  </p>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--blue-100)] px-2.5 py-1 text-[12px] font-semibold text-[var(--navy-700)]">
                    <Icon icon={ICONS.download} width={13} height={13} aria-hidden="true" />
                    PDF ready (A4)
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] font-bold text-[var(--navy-700)]">
                      {selectedRow.id}
                    </span>
                    <ForReviewChip />
                  </div>
                  <p className="text-[13px] font-bold text-[var(--ink-900)]">
                    {selectedRow.vessel}
                  </p>
                  <p className="font-mono text-[12px] text-[var(--ink-500)] tabular-nums">
                    Ship ID {selectedRow.mmsi} • {selectedRow.flag}
                  </p>
                  <p className="text-[12px] leading-relaxed text-[var(--ink-600)]">
                    {selectedRow.rule}
                  </p>
                  <p className="font-mono text-[12px] text-[var(--ink-500)] tabular-nums">
                    {selectedRow.startUtc}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Dock: Results Table & Sources Accordion */}
          <div className="border-t border-[var(--blue-200)] bg-[var(--white)]">
            <div className="flex items-center gap-4 border-b border-[var(--blue-200)] bg-[var(--blue-50)] px-4 py-2 text-[12px] font-bold">
              <span
                className={
                  activeDockTab === 'results'
                    ? 'border-b-2 border-[var(--navy-700)] pb-0.5 text-[var(--navy-700)]'
                    : 'text-[var(--ink-500)]'
                }
              >
                Results ({MOCK_EVENTS.length})
              </span>
              <span
                className={
                  activeDockTab === 'sources'
                    ? 'border-b-2 border-[var(--navy-700)] pb-0.5 text-[var(--navy-700)]'
                    : 'text-[var(--ink-500)]'
                }
              >
                Sources & Rules
              </span>
            </div>

            {activeDockTab === 'sources' ? (
              <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2">
                <div className="rounded-[8px] border border-[var(--blue-200)] bg-[var(--blue-50)] p-3">
                  <p className="text-[12px] font-bold text-[var(--navy-700)]">What was checked</p>
                  <p className="mt-1 text-[12px] text-[var(--ink-900)]">
                    Ships with tracker off in Nigerian waters (last 90 days, 12+ hours, 50+ NM offshore)
                  </p>
                </div>
                <div className="rounded-[8px] border border-[var(--blue-200)] bg-[var(--blue-50)] p-3">
                  <p className="text-[12px] font-bold text-[var(--navy-700)]">
                    Where this data comes from
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--ink-600)]">
                    Global Fishing Watch (CC BY-NC 4.0); Marine Regions boundary (CC BY 4.0); Sea Fisheries Regulations 1992.
                  </p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-[13px] tabular-nums">
                  <thead className="bg-[var(--blue-100)] text-[12px] font-bold text-[var(--navy-700)]">
                    <tr>
                      <th scope="col" className="px-3 py-2">Type</th>
                      <th scope="col" className="px-3 py-2">Vessel</th>
                      <th scope="col" className="px-3 py-2">Start (UTC)</th>
                      <th scope="col" className="px-3 py-2">Offshore</th>
                      <th scope="col" className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--blue-200)]">
                    {MOCK_EVENTS.map((row) => {
                      const isSelected = showSelectionLink && selectedId === row.id
                      return (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedId(row.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-[var(--blue-100)] border-l-4 border-l-[var(--blue-500)]'
                              : 'hover:bg-[var(--blue-50)]'
                          }`}
                        >
                          <td className="px-3 py-2">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-900)]">
                              <EventMarkerIcon type={row.type} size={15} />
                              {EVENT_STYLES[row.type].label}
                            </span>
                          </td>
                          <td className="px-3 py-2 font-semibold text-[var(--ink-900)]">
                            {row.vessel}
                          </td>
                          <td className="px-3 py-2 font-mono text-[12px] text-[var(--ink-600)]">
                            {row.startUtc}
                          </td>
                          <td className="px-3 py-2 text-[var(--ink-600)]">{row.distanceNm} NM</td>
                          <td className="px-3 py-2">
                            <ForReviewChip />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
