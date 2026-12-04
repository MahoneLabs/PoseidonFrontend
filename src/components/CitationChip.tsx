interface CitationChipProps {
  rowId: string
  active?: boolean
  onHover?: (rowId: string | null) => void
  onSelect?: (rowId: string) => void
}

/**
 * Interactive sentence-level citation chip linking a briefing statement to its underlying data row.
 */
export function CitationChip({
  rowId,
  active = false,
  onHover,
  onSelect,
}: CitationChipProps) {
  return (
    <button
      type="button"
      onMouseEnter={() => onHover?.(rowId)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(rowId)}
      onBlur={() => onHover?.(null)}
      onClick={() => onSelect?.(rowId)}
      aria-label={`Inspect underlying data row ${rowId}`}
      className={`mx-0.5 inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[12px] font-semibold transition-colors duration-150 cursor-pointer border ${
        active
          ? 'bg-[var(--blue-600)] text-[var(--white)] border-[var(--blue-600)]'
          : 'bg-[var(--blue-100)] text-[var(--navy-700)] border-[var(--blue-200)] hover:bg-[var(--blue-200)]'
      }`}
    >
      [{rowId}]
    </button>
  )
}
