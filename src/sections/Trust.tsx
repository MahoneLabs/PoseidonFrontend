import { useState } from 'react'
import { Icon } from '@iconify/react'
import { CitationChip } from '../components/CitationChip'
import { ForReviewChip } from '../components/ForReviewChip'
import { ICONS } from '../lib/icons'

const TRUST_ROWS = [
  {
    id: 'R-014',
    vessel: 'MV LAGOS TRADER',
    mmsi: '657204810',
    event: 'Tracker off · 14 hours',
    location: '63 NM offshore',
    timeUtc: '2026-10-14 02:15 UTC',
  },
  {
    id: 'R-019',
    vessel: 'MT BONNY CREST',
    mmsi: '657819204',
    event: 'Stopped offshore · 9.5 hours',
    location: '38 NM off Bonny',
    timeUtc: '2026-10-16 11:40 UTC',
  },
  {
    id: 'R-031',
    vessel: 'FV LEKKI HARVEST',
    mmsi: '657441098',
    event: 'Coastal fishing · 4.1 hours',
    location: '3 NM off Lekki',
    timeUtc: '2026-10-21 05:30 UTC',
  },
]

const TRUST_PRINCIPLES = [
  {
    icon: ICONS.shieldCheck,
    title: 'Clear checks, never guesswork',
    body: 'Every question runs a transparent search with visible rules. Poseidon never guesses or invents missing details.',
  },
  {
    icon: ICONS.scale,
    title: 'Every flag labelled "For review"',
    body: 'Poseidon highlights patterns for human judgement using neutral wording and neutral badges, never accusatory labels.',
  },
  {
    icon: ICONS.fileText,
    title: 'Nothing without a source',
    body: 'Every factual sentence in a briefing links back to its vessel record. Statements without a backing record are never shown.',
  },
]

export function Trust() {
  const [activeRowId, setActiveRowId] = useState<string | null>('R-014')

  return (
    <section
      id="trust"
      aria-labelledby="trust-heading"
      className="relative z-10 border-y border-[var(--blue-200)] bg-[var(--white)] py-16 sm:py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--blue-600)]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--blue-600)]"
              aria-hidden="true"
            />
            Trust &amp; Citations
          </p>
          <h2
            id="trust-heading"
            className="mt-2.5 text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[var(--navy-900)] sm:text-[42px]"
          >
            Every fact links back to{' '}
            <span className="text-[var(--blue-600)]">its ship record.</span>
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-6 sm:mt-12 sm:gap-8 lg:grid-cols-12">
          {/* Left: Interactive Briefing Excerpt + Linked Evidence Table */}
          <div className="space-y-4 sm:space-y-5 lg:col-span-7">
            <div className="overflow-hidden rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--navy-900)] px-4 py-3 text-[var(--white)] sm:px-5 sm:py-3.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--blue-300)] sm:text-[12px]">
                    Briefing Excerpt
                  </p>
                  <p className="text-[14px] font-bold sm:text-[15px]">
                    Nigerian Waters Summary (Oct 2026 UTC)
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-[var(--blue-300)] sm:text-[12px]">
                  <span className="sm:hidden">Tap a tag</span>
                  <span className="hidden sm:inline">Hover a tag</span>
                </span>
              </div>

              <div className="space-y-3 p-4 text-[13.5px] leading-relaxed text-[var(--ink-900)] sm:space-y-3.5 sm:p-5 sm:text-[14px]">
                <p>
                  <strong>Verified facts:</strong> MV LAGOS TRADER turned off its ship tracker for 14 hours starting 63 nautical miles offshore on 14 October 2026 UTC
                  <CitationChip
                    rowId="R-014"
                    active={activeRowId === 'R-014'}
                    onHover={setActiveRowId}
                    onSelect={setActiveRowId}
                  />
                  . Two days later, MT BONNY CREST drifted slowly under 2 knots for 9.5 hours at 38 nautical miles off Bonny
                  <CitationChip
                    rowId="R-019"
                    active={activeRowId === 'R-019'}
                    onHover={setActiveRowId}
                    onSelect={setActiveRowId}
                  />
                  .
                </p>
                <p>
                  <strong>Review note:</strong> Trawling activity was spotted 3 nautical miles off Lekki inside the 5 nautical mile coastal zone protected by the Sea Fisheries Regulations 1992
                  <CitationChip
                    rowId="R-031"
                    active={activeRowId === 'R-031'}
                    onHover={setActiveRowId}
                    onSelect={setActiveRowId}
                  />
                  . All three events remain flagged for review.
                </p>
              </div>
            </div>

            {/* Linked Backing Records (Mobile Cards) */}
            <div className="space-y-2 sm:hidden">
              {TRUST_ROWS.map((row) => {
                const highlighted = activeRowId === row.id
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setActiveRowId(row.id)}
                    className={`w-full rounded-[12px] border p-3.5 text-left transition-colors ${
                      highlighted
                        ? 'border-[var(--blue-500)] bg-[var(--blue-100)]/80 shadow-xs'
                        : 'border-[var(--blue-200)] bg-[var(--white)] hover:bg-[var(--blue-50)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11.5px] font-bold text-[var(--navy-700)]">
                        {row.id}
                      </span>
                      <ForReviewChip />
                    </div>
                    <p className="mt-1 text-[14px] font-bold text-[var(--ink-900)]">
                      {row.vessel}{' '}
                      <span className="font-mono text-[11.5px] font-normal text-[var(--ink-500)]">
                        · {row.mmsi}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[var(--ink-600)]">
                      {row.event} &middot; {row.location}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--ink-500)] tabular-nums">
                      {row.timeUtc}
                    </p>
                  </button>
                )
              })}
            </div>

            {/* Linked Backing Table (sm+) */}
            <div className="hidden overflow-hidden rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-card)] sm:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-[13px] tabular-nums">
                  <caption className="sr-only">
                    Underlying vessel event rows cited by the briefing excerpt
                  </caption>
                  <thead className="bg-[var(--blue-100)] text-[12px] font-bold text-[var(--navy-700)]">
                    <tr>
                      <th scope="col" className="px-3.5 py-2.5">Ref</th>
                      <th scope="col" className="px-3.5 py-2.5">Vessel</th>
                      <th scope="col" className="px-3.5 py-2.5">Pattern</th>
                      <th scope="col" className="px-3.5 py-2.5">Start (UTC)</th>
                      <th scope="col" className="px-3.5 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--blue-200)]">
                    {TRUST_ROWS.map((row) => {
                      const highlighted = activeRowId === row.id
                      return (
                        <tr
                          key={row.id}
                          onMouseEnter={() => setActiveRowId(row.id)}
                          onClick={() => setActiveRowId(row.id)}
                          className={`cursor-pointer transition-colors ${
                            highlighted
                              ? 'bg-[var(--blue-100)] border-l-4 border-l-[var(--blue-500)]'
                              : 'hover:bg-[var(--blue-50)]'
                          }`}
                        >
                          <td className="px-3.5 py-2.5 font-mono text-[12px] font-bold text-[var(--navy-700)]">
                            {row.id}
                          </td>
                          <td className="px-3.5 py-2.5">
                            <span className="font-semibold text-[var(--ink-900)]">{row.vessel}</span>
                            <span className="block font-mono text-[12px] text-[var(--ink-500)]">
                              {row.mmsi}
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5 text-[var(--ink-600)]">
                            {row.event}
                            <span className="block text-[12px] text-[var(--ink-500)]">
                              {row.location}
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-[12px] text-[var(--ink-600)]">
                            {row.timeUtc}
                          </td>
                          <td className="px-3.5 py-2.5">
                            <ForReviewChip />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right: Three Principles + Honest Blind-Spot Note */}
          <div className="space-y-4 lg:col-span-5">
            <ul className="space-y-4">
              {TRUST_PRINCIPLES.map((item) => (
                <li
                  key={item.title}
                  className="rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)] p-5"
                >
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--blue-100)] text-[var(--navy-700)] border border-[var(--blue-200)]">
                      <Icon icon={item.icon} width={18} height={18} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-[16px] font-bold text-[var(--navy-900)]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-600)]">
                        {item.body}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Honest blind-spots note */}
            <aside
              aria-label="Data coverage limitations"
              className="rounded-[12px] border border-[var(--warning-fg)]/30 bg-[var(--warning-bg)] p-4"
            >
              <div className="flex items-start gap-2.5">
                <Icon
                  icon={ICONS.info}
                  width={18}
                  height={18}
                  className="mt-0.5 shrink-0 text-[var(--warning-fg)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-[13px] font-bold text-[var(--ink-900)]">
                    Honest data limits
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-600)]">
                    Small boats under about 15 metres and canoes without ship trackers are not visible, and some ships switch off their tracker for safety.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}
