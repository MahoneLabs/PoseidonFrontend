import { Counter } from '../components/Counter'

const STATS = [
  {
    id: 'capture',
    value: <Counter from={0} to={3} prefix="Under " suffix="%" />,
    caption: 'of maritime value moving through Nigerian waters is captured locally.',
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
    value: <Counter from={0} to={2.19} decimals={2} suffix="M bbl" />,
    caption: 'of crude estimated stolen offshore in Q4 2025.',
  },
  {
    id: 'imports',
    value: <Counter from={0} to={1.2} decimals={1} prefix="$" suffix="B" />,
    caption: 'of fish imported into Nigeria every year.',
  },
]

export function Problem() {
  return (
    <section
      id="problem"
      aria-labelledby="problem-heading"
      className="border-b border-[var(--blue-200)] bg-[var(--white)] py-14 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-2 pb-8 sm:flex-row sm:items-end">
          <h2
            id="problem-heading"
            className="text-[20px] font-bold tracking-[-0.015em] text-[var(--navy-900)] sm:text-[22px]"
          >
            The data exists. The tools to read it don&apos;t.
          </h2>
          <p className="text-[12px] font-semibold text-[var(--ink-500)]">
            Source: Poseidon PRD, 2026
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-6 border-t border-[var(--blue-200)] pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((stat) => (
            <li key={stat.id} className="space-y-1.5">
              <div className="text-[30px] font-extrabold tracking-[-0.02em] text-[var(--navy-700)]">
                {stat.value}
              </div>
              <p className="text-[14px] leading-relaxed text-[var(--ink-600)]">
                {stat.caption}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
