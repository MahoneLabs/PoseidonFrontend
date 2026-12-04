interface ForReviewChipProps {
  className?: string
}

/**
 * Mandatory neutral flag badge per Copy Rules (§4.5):
 * Always blue-100 fill with navy-700 text — never red.
 */
export function ForReviewChip({ className = '' }: ForReviewChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold leading-none bg-[var(--blue-100)] text-[var(--navy-700)] border border-[var(--blue-200)] whitespace-nowrap ${className}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full bg-[var(--navy-700)]"
        aria-hidden="true"
      />
      For review
    </span>
  )
}
