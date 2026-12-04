import { useState } from 'react'
import { MockWorkspace } from '../components/MockWorkspace'

const TABS = [
  {
    step: 0,
    label: '01 · Ask',
    summary: 'Ask a plain-English question and see the exact verified tool and arguments run.',
  },
  {
    step: 2,
    label: '02 · Map & Table',
    summary: 'Inspect flagged events on an offline Nigerian EEZ chart synced two-way with the results table.',
  },
  {
    step: 3,
    label: '03 · Sources',
    summary: 'Review the dataset, licence, copyable arguments, and published threshold citations.',
  },
  {
    step: 4,
    label: '04 · Cited Briefing',
    summary: 'Generate an A4 briefing where every factual sentence links back to its data row.',
  },
]

export function HowItWorks() {
  const [activeStep, setActiveStep] = useState(2)
  const currentTab = TABS.find((t) => t.step === activeStep) ?? TABS[1]

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="bg-[var(--blue-50)] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="section-label">How It Works</p>
          <h2
            id="how-it-works-heading"
            className="mt-2.5 text-[30px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--navy-900)] sm:text-[40px]"
          >
            Ask a question. Inspect the map. Export a cited briefing.
          </h2>
          <p className="mt-3 text-[16px] text-[var(--ink-600)]">
            {currentTab.summary}
          </p>
        </div>

        {/* Clean pill switcher */}
        <div
          role="tablist"
          aria-label="Poseidon workflow stages"
          className="mx-auto mt-8 flex flex-wrap items-center justify-center gap-2"
        >
          {TABS.map((tab) => {
            const active = activeStep === tab.step
            return (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveStep(tab.step)}
                className={`cursor-pointer rounded-full px-4 py-2 text-[13px] font-semibold transition-all duration-150 border ${
                  active
                    ? 'border-[var(--blue-600)] bg-[var(--blue-600)] text-[var(--white)] shadow-[var(--shadow-card)]'
                    : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--navy-700)] hover:bg-[var(--blue-100)]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Interactive Workspace Preview */}
        <div className="mt-8" aria-live="polite">
          <MockWorkspace step={activeStep} />
        </div>
      </div>
    </section>
  )
}
