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
        rangePrefix=" to $"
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
      aria-label="Key maritime figures"
      className="border-b border-[var(--blue-200)] bg-[var(--white)] py-10 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {STATS.map((stat) => (
            <li
              key={stat.id}
              className="rounded-[16px] border border-[var(--blue-200)] bg-[var(--blue-50)]/60 p-4 sm:p-5"
            >
              <div className="text-[24px] font-extrabold tracking-[-0.02em] text-[var(--navy-700)] sm:text-[30px]">
                {stat.value}
              </div>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-600)] sm:mt-2 sm:text-[14px]">
                {stat.caption}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
