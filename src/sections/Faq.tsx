import * as Accordion from '@radix-ui/react-accordion'
import { Icon } from '@iconify/react'
import { ICONS } from '../lib/icons'

const FAQ_ITEMS = [
  {
    id: 'q1',
    question: "Where does Poseidon's vessel data come from?",
    answer:
      'Poseidon uses open ship-tracking data from Global Fishing Watch (CC BY-NC 4.0), indicative Nigerian maritime boundaries from Marine Regions (CC BY 4.0), and coastlines from Natural Earth. Every answer shows its exact source and licence.',
  },
  {
    id: 'q2',
    question: 'Does Poseidon accuse vessels of wrongdoing?',
    answer:
      'No. Every pattern Poseidon surfaces carries a neutral "For review" badge for human judgement. Each flag states the exact published rule in plain words, such as a tracker switched off for 12 hours or more at least 50 nautical miles offshore.',
  },
  {
    id: 'q3',
    question: 'Do analysts need to write code or use specialist mapping software?',
    answer:
      'No. Team members type or speak a plain-English question, like asking which trawlers fished within 5 nautical miles of the coast in October, and receive a linked map, vessel list, sources, and a ready-to-share briefing.',
  },
  {
    id: 'q4',
    question: 'Can analysts use voice commands and hear answers read aloud?',
    answer:
      'Yes. Tap the microphone to ask a question or issue commands like "Zoom to Bonny", "Show results", or "Make a briefing", and use Read Aloud or Explain All to hear vessel tracks, rules, and briefings spoken clearly.',
  },
  {
    id: 'q5',
    question: 'What can satellite ship tracking not see?',
    answer:
      'Boats under about 15 metres and canoes without ship trackers are not visible, and some ships switch off their tracker for safety. Poseidon displays this reminder clearly beneath results so every briefing stays honest.',
  },
  {
    id: 'q6',
    question: 'Does Nigerian agency data stay inside Nigeria?',
    answer:
      'Yes. Poseidon can be hosted on Galaxy Backbone or in a Lagos data centre, aligns with the Nigeria Data Protection Act 2023, and never displays crew or personal owner details.',
  },
  {
    id: 'q7',
    question: "How does Poseidon check Nigeria's 5 nautical mile coastal rule?",
    answer:
      'Nigeria’s Sea Fisheries Regulations 1992 reserve the first 5 nautical miles from the coast for artisanal fishing. Poseidon shows that coastal corridor directly on the map and flags industrial trawling patterns inside it for review.',
  },
]

export function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-t border-[var(--blue-200)] bg-[var(--white)] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div>
          <p className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--blue-600)]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--blue-600)]"
              aria-hidden="true"
            />
            FAQ
          </p>
          <h2
            id="faq-heading"
            className="mt-2.5 text-[34px] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--navy-900)] sm:text-[46px]"
          >
            Questions, answered.
          </h2>
          <p className="mt-3 text-[16px] text-[var(--ink-500)]">
            Something else on your mind?{' '}
            <a
              href="mailto:poseidon@gmail.com"
              className="font-semibold text-[var(--blue-600)] transition-colors hover:text-[var(--navy-700)]"
            >
              Email the team.
            </a>
          </p>
        </div>

        <Accordion.Root
          type="single"
          collapsible
          className="mt-10 divide-y divide-[var(--blue-200)] overflow-hidden rounded-[20px] border border-[var(--blue-200)] bg-[var(--white)]"
        >
          {FAQ_ITEMS.map((item) => (
            <Accordion.Item key={item.id} value={item.id} className="group">
              <Accordion.Header>
                <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left text-[15px] font-semibold text-[var(--navy-900)] transition-colors hover:bg-[var(--blue-50)]/60 sm:text-[16px]">
                  <span>{item.question}</span>
                  <Icon
                    icon={ICONS.chevronDown}
                    width={18}
                    height={18}
                    aria-hidden="true"
                    className="shrink-0 text-[var(--blue-600)] transition-transform duration-200 group-data-[state=open]:rotate-180"
                  />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="px-6 pb-5 pt-0 text-[14px] leading-relaxed text-[var(--ink-600)]">
                {item.answer}
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  )
}
