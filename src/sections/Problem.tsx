import { Counter } from '../components/Counter'

const STATS = [
  {
    id: 'capture',
    value: <Counter from={0} to={3} prefix="Less than " suffix="%" />,
    caption: 'of the value moving through Nigeria’s waters is captured locally.',
  },
  {
    id: 'fishing',
    value: (
      <Counter
        from={0}
        to={70}
        prefix="$"
        suffix="M"
        rangeTo={450}
        rangePrefix="–$"
        rangeSuffix="M+"
      />
    ),
    caption: 'estimated annual cost of unregulated and unreported fishing.',
  },
  {
    id: 'crude',
    value: <Counter from={0} to={2.19} decimals={2} suffix="M barrels" />,
    caption: 'of crude stolen in the last quarter of 2025 alone.',
  },
  {
    id: 'imports',
    value: <Counter from={0} to={1.2} decimals={1} prefix="$" suffix="B" />,
    caption: 'worth of fish Nigeria still imports every year.',
  },
]

export function Problem() {
  return (
    <section
      id="problem"
      aria-labelledby="problem-heading"
      className="border-b border-[var(--blue-200)] bg-[var(--white)] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--blue-600)]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--blue-600)]"
                aria-hidden="true"
              />
              The problem
            </p>
            <h2
              id="problem-heading"
              className="mt-2.5 text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--navy-900)] sm:text-[38px]"
            >
              The vessel data exists.{' '}
              <span className="text-[var(--blue-600)]">
                Reading it shouldn&apos;t take code.
              </span>
            </h2>
          </div>

          <div className="space-y-3 text-[15px] leading-relaxed text-[var(--ink-600)] lg:col-span-6">
            <p>
              At the BEAP launch in September, NIMASA&apos;s Director-General noted that Nigeria captures less than 3% of the value moving through its own waters. Global Fishing Watch already publishes vessel activity openly, and Nigeria has joined Norway&apos;s Blue Justice programme for satellite ship tracking.
            </p>
            <p>
              The challenge is that this information sits spread across separate agencies and systems — and getting useful answers out of it usually requires specialists who can write code or operate complex mapping software.
            </p>
          </div>
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-5 border-t border-[var(--blue-200)] pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((stat) => (
            <li
              key={stat.id}
              className="rounded-[16px] border border-[var(--blue-200)] bg-[var(--blue-50)]/60 p-5"
            >
              <div className="text-[28px] font-extrabold tracking-[-0.02em] text-[var(--navy-700)] sm:text-[30px]">
                {stat.value}
              </div>
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--ink-600)]">
                {stat.caption}
              </p>
            </li>
          ))}
        </ul>

        <p className="mt-5 text-[12px] font-semibold text-[var(--ink-500)]">
          Source: Poseidon PRD, 2026 &middot; NIMASA BEAP Launch
        </p>
      </div>
    </section>
  )
}
