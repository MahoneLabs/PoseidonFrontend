import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '@iconify/react'
import {
  getCoreRowModel,
  getSortedRowModel,
  useLegacyTable,
  type LegacyColumnDef,
} from '@tanstack/react-table/legacy'
import { FlexRender } from '@tanstack/react-table/flex-render'
import { useVirtualizer } from '@tanstack/react-virtual'
import { EVENT_STYLES, PRIMARY_DETECTION_TYPES, type EventType } from '../lib/eventStyles'
import { EventMarkerIcon } from '../components/EventMarkerIcon'
import { ForReviewChip } from '../components/ForReviewChip'
import { formatDurationHours, formatNm, formatUtcTimestamp } from '../lib/format'
import { getCountryFlagInfo } from '../lib/countryFlags'
import type { FlaggedEventDto, VesselDto } from '../services/types'
import { UseGetAnswerEventsQuery } from '../services/queries/ai'
import { useWorkspaceStore } from '../state/useWorkspaceStore'

interface WorkspaceEventsTableProps {
  answerId: string
  events: FlaggedEventDto[]
  vessels: VesselDto[]
  nextCursor?: string | null
}

interface TableRowItem {
  id: string
  type: EventType
  typeLabel: string
  vesselName: string
  flag: string
  startUtc: string
  duration: string
  distance: string
  ruleLabel: string
}

const RESULT_FILTER_TYPES: EventType[] = [...PRIMARY_DETECTION_TYPES, 'port_visit']

const KNOWN_TYPES = new Set<EventType>([
  'ais_gap',
  'loitering',
  'encounter',
  'inshore_fishing',
  'port_visit',
  'dark_vessel',
])

export function WorkspaceEventsTable({
  answerId,
  events,
  vessels,
  nextCursor,
}: WorkspaceEventsTableProps) {
  const selectedEventId = useWorkspaceStore((s) => s.selectedEventId)
  const setSelectedEventId = useWorkspaceStore((s) => s.setSelectedEventId)
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab)
  const dispatchMapCommand = useWorkspaceStore((s) => s.dispatchMapCommand)
  const eventTypeFilter = useWorkspaceStore((s) => s.eventTypeFilter)
  const setEventTypeFilter = useWorkspaceStore((s) => s.setEventTypeFilter)
  const loadMoreTrigger = useWorkspaceStore((s) => s.loadMoreTrigger)

  const handleRowClick = (eventId: string) => {
    setSelectedEventId(eventId)
    dispatchMapCommand({ type: 'focus_event', eventId })
    setActiveTab('map')
  }

  const [loadMoreCursor, setLoadMoreCursor] = useState<string | null>(null)
  const [extraEvents, setExtraEvents] = useState<FlaggedEventDto[]>([])
  const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([])

  const { answerEventsData, answerEventsIsFetching } = UseGetAnswerEventsQuery(
    answerId,
    loadMoreCursor,
    Boolean(loadMoreCursor),
  )

  const allEvents = useMemo(() => {
    const merged = [...events, ...extraEvents]
    if (answerEventsData?.data?.events) {
      const seen = new Set(merged.map((e) => e.id))
      for (const ev of answerEventsData.data.events) {
        if (!seen.has(ev.id)) merged.push(ev)
      }
    }
    return merged
  }, [events, extraEvents, answerEventsData])

  const effectiveNextCursor =
    answerEventsData?.data?.nextCursor !== undefined
      ? answerEventsData.data.nextCursor
      : nextCursor

  const vesselById = useMemo(() => {
    const map = new Map<string, VesselDto>()
    for (const v of vessels) map.set(v.id, v)
    return map
  }, [vessels])

  const rowsData = useMemo<TableRowItem[]>(() => {
    const filtered =
      eventTypeFilter === 'all'
        ? allEvents
        : allEvents.filter((e) => e.type === eventTypeFilter)

    return filtered.map((ev) => {
      const normType: EventType = KNOWN_TYPES.has(ev.type as EventType)
        ? (ev.type as EventType)
        : 'ais_gap'
      const vessel = ev.vesselIds?.[0] ? vesselById.get(ev.vesselIds[0]) : undefined
      return {
        id: ev.id,
        type: normType,
        typeLabel: EVENT_STYLES[normType].label,
        vesselName:
          vessel?.name ||
          (vessel?.mmsi ? `Vessel ${vessel.mmsi}` : ev.vesselIds?.[0]?.slice(0, 10) || 'Unknown vessel'),
        flag: vessel?.flag || 'N/A',
        startUtc: formatUtcTimestamp(ev.start),
        duration:
          typeof ev.durationHours === 'number' ? formatDurationHours(ev.durationHours) : 'N/A',
        distance:
          typeof ev.distanceFromShoreNm === 'number'
            ? formatNm(ev.distanceFromShoreNm)
            : 'N/A',
        ruleLabel: ev.rule.label,
      }
    })
  }, [allEvents, eventTypeFilter, vesselById])

  const columns = useMemo<LegacyColumnDef<TableRowItem>[]>(
    () => [
      {
        accessorKey: 'typeLabel',
        header: 'Pattern',
        cell: (info) => (
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--navy-900)]">
            <EventMarkerIcon type={info.row.original.type} size={15} />
            {info.getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: 'vesselName',
        header: 'Vessel',
        cell: (info) => (
          <span className="font-semibold text-[var(--ink-900)]">{info.getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'flag',
        header: 'Flag',
        cell: (info) => {
          const { alpha2, code, name } = getCountryFlagInfo(info.getValue<string>())
          return (
            <span
              title={name}
              className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold text-[var(--navy-900)]"
            >
              {alpha2 ? (
                <Icon
                  icon={`flag:${alpha2}-4x3`}
                  width={18}
                  height={13}
                  aria-hidden="true"
                  className="shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgba(15,23,42,0.12)]"
                />
              ) : (
                <Icon
                  icon="lucide:flag"
                  width={14}
                  height={14}
                  aria-hidden="true"
                  className="shrink-0 text-[var(--ink-400)]"
                />
              )}
              <span>{code}</span>
            </span>
          )
        },
      },
      {
        accessorKey: 'startUtc',
        header: 'Start (UTC)',
        cell: (info) => (
          <span className="font-mono text-[12px] text-[var(--ink-600)]">
            {info.getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: 'duration',
        header: 'Duration',
      },
      {
        accessorKey: 'distance',
        header: 'Offshore',
      },
      {
        id: 'status',
        header: 'Status',
        cell: () => <ForReviewChip />,
      },
    ],
    [],
  )

  const table = useLegacyTable({
    data: rowsData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  const tableRows = table.getRowModel().rows
  const scrollParentRef = useRef<HTMLDivElement | null>(null)

  const rowVirtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 46,
    overscan: 8,
  })

  const handleLoadMore = useCallback(() => {
    if (!effectiveNextCursor) return
    if (answerEventsData?.data?.events) {
      setExtraEvents((prev) => [...prev, ...answerEventsData.data.events])
    }
    setLoadMoreCursor(effectiveNextCursor)
  }, [effectiveNextCursor, answerEventsData])

  // Trigger pagination when voice command "load_more" fires
  const lastLoadMoreRef = useRef(loadMoreTrigger)
  useEffect(() => {
    if (loadMoreTrigger !== lastLoadMoreRef.current) {
      lastLoadMoreRef.current = loadMoreTrigger
      handleLoadMore()
    }
  }, [loadMoreTrigger, handleLoadMore])

  return (
    <div className="space-y-3">
      {/* Event type filter chips */}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div
          className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
          role="group"
          aria-label="Filter results by event type"
        >
          <button
            type="button"
            onClick={() => setEventTypeFilter('all')}
            className={`shrink-0 cursor-pointer rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors ${
              eventTypeFilter === 'all'
                ? 'border-[var(--blue-600)] bg-[var(--blue-600)] text-[var(--white)]'
                : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--navy-700)] hover:bg-[var(--blue-100)]'
            }`}
          >
            All ({allEvents.length})
          </button>
          {RESULT_FILTER_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setEventTypeFilter(type)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors ${
                eventTypeFilter === type
                  ? 'border-[var(--blue-600)] bg-[var(--blue-600)] text-[var(--white)]'
                  : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--navy-700)] hover:bg-[var(--blue-100)]'
              }`}
            >
              <EventMarkerIcon type={type} size={13} />
              {EVENT_STYLES[type].label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-[var(--ink-500)] tabular-nums">
          <span>Showing {rowsData.length} rows</span>
          <span className="text-[11px] font-normal text-[var(--ink-500)] sm:hidden">
            Swipe table &rarr;
          </span>
        </div>
      </div>

      {/* Virtualized TanStack Table */}
      <div className="overflow-hidden rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)]">
        <div ref={scrollParentRef} className="max-h-[340px] overflow-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-[13px] tabular-nums">
            <thead className="sticky top-0 z-10 bg-[var(--blue-100)] text-[12px] font-bold text-[var(--navy-700)]">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      scope="col"
                      onClick={header.column.getToggleSortingHandler()}
                      className="cursor-pointer select-none px-3.5 py-2.5 whitespace-nowrap"
                    >
                      {header.isPlaceholder ? null : (
                        <FlexRender
                          header={header}
                        />
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {tableRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-8 text-center text-[13px] text-[var(--ink-500)]"
                  >
                    No matching vessel events for this filter.
                  </td>
                </tr>
              ) : (
                <>
                  {rowVirtualizer.getVirtualItems().length > 0 &&
                    rowVirtualizer.getVirtualItems()[0].start > 0 && (
                      <tr aria-hidden="true">
                        <td
                          colSpan={columns.length}
                          style={{ height: rowVirtualizer.getVirtualItems()[0].start }}
                        />
                      </tr>
                    )}

                  {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                    const row = tableRows[virtualRow.index]
                    const isSelected = selectedEventId === row.original.id

                    return (
                      <tr
                        key={row.id}
                        onClick={() => handleRowClick(row.original.id)}
                        title="Click to view this event and vessel track on the map"
                        className={`cursor-pointer border-t border-[var(--blue-200)] transition-colors ${
                          isSelected
                            ? 'bg-[var(--blue-100)] border-l-4 border-l-[var(--blue-500)]'
                            : 'hover:bg-[var(--blue-50)]'
                        }`}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-3.5 py-2.5 whitespace-nowrap">
                            <FlexRender cell={cell} />
                          </td>
                        ))}
                      </tr>
                    )
                  })}

                  {rowVirtualizer.getVirtualItems().length > 0 && (
                    <tr aria-hidden="true">
                      <td
                        colSpan={columns.length}
                        style={{
                          height:
                            rowVirtualizer.getTotalSize() -
                            rowVirtualizer.getVirtualItems()[
                              rowVirtualizer.getVirtualItems().length - 1
                            ].end,
                        }}
                      />
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {effectiveNextCursor && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={answerEventsIsFetching}
            className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-4 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)] disabled:opacity-50"
          >
            {answerEventsIsFetching ? 'Loading more events…' : 'Load more events'}
          </button>
        </div>
      )}
    </div>
  )
}
