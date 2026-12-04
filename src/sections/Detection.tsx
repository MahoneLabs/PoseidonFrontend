import { ForReviewChip } from '../components/ForReviewChip'
import { EventMarkerIcon } from '../components/EventMarkerIcon'
import { EVENT_STYLES, PRIMARY_DETECTION_TYPES } from '../lib/eventStyles'

export function Detection() {
  return (
    <section
      id="detection"
      aria-labelledby="detection-heading"
      className="border-y border-[var(--blue-200)] bg-[var(--white)] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="section-label">Detection Rules</p>
            <h2
              id="detection-heading"
              className="mt-2.5 text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--navy-900)] sm:text-[38px]"
            >
              Four published detection rules.
            </h2>
          </div>
          <p className="max-w-md text-[14px] text-[var(--ink-600)]">
            Every event pairs a distinct geometric shape with a published rule and a neutral <strong className="text-[var(--navy-700)]">For review</strong> badge.
          </p>
        </div>

        <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRIMARY_DETECTION_TYPES.map((type) => {
            const spec = EVENT_STYLES[type]
            return (
              <li
                key={type}
                className="flex flex-col justify-between rounded-[14px] border border-[var(--blue-200)] bg-[var(--blue-50)]/60 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--blue-500)] hover:bg-[var(--white)] hover:shadow-[var(--shadow-card)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--blue-200)] bg-[var(--white)]">
                      <EventMarkerIcon type={type} size={20} />
                    </span>
                    <ForReviewChip />
                  </div>

                  <h3 className="mt-4 text-[17px] font-bold text-[var(--navy-900)]">
                    {spec.label}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-600)]">
                    {spec.ruleSummary}.
                  </p>
                </div>

                <div className="mt-5 border-t border-[var(--blue-200)] pt-3 text-[12px] font-semibold text-[var(--ink-500)]">
                  {spec.citation}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
