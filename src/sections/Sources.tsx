import { Icon } from '@iconify/react'
import { SplitText } from '../components/SplitText'
import { Chip } from '../components/Chip'
import { ICONS } from '../lib/icons'

const DATA_SOURCES = [
  {
    name: 'Global Fishing Watch',
    licence: 'CC BY-NC 4.0',
    role: 'Vessel AIS tracks, AIS gap events, loitering, encounters, and fishing-effort detections.',
    credit: 'Data from Global Fishing Watch (CC BY-NC 4.0).',
  },
  {
    name: 'Marine Regions',
    licence: 'CC BY 4.0',
    role: 'Nigerian Exclusive Economic Zone (EEZ) maritime boundary polygon (indicative, not a legal boundary).',
    credit: 'EEZ from Marine Regions (CC BY 4.0).',
  },
  {
    name: 'Natural Earth',
    licence: 'Public Domain',
    role: 'Bundled offline vector coastlines and landmass geometry — zero third-party map tiles required at runtime.',
    credit: 'Coastline from Natural Earth.',
  },
  {
    name: 'Sea Fisheries Regulations 1992',
    licence: 'Nigerian Statutory Rule',
    role: 'Defines the 5 nautical mile artisanal inshore fishing corridor referenced in inshore-zone detections.',
    credit: 'Federal Republic of Nigeria, Sea Fisheries Regulations 1992.',
  },
]

export function Sources() {
  return (
    <section
      id="sources"
      aria-labelledby="sources-heading"
      className="relative z-10 bg-[var(--blue-50)] py-24 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="section-label">Data Sources & Licences</p>
          <SplitText
            as="h2"
            text="Open provenance on every screen and every briefing."
            className="mt-2.5 text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--navy-700)] sm:text-[36px]"
          />
        </div>

        <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {DATA_SOURCES.map((src) => (
            <li
              key={src.name}
              className="flex flex-col justify-between rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] p-5 shadow-[var(--shadow-card)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Icon
                    icon={ICONS.database}
                    width={18}
                    height={18}
                    className="text-[var(--blue-500)]"
                    aria-hidden="true"
                  />
                  <Chip variant="mono">{src.licence}</Chip>
                </div>
                <h3 className="mt-3.5 text-[16px] font-bold text-[var(--navy-900)]">
                  {src.name}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-600)]">
                  {src.role}
                </p>
              </div>
              <p className="mt-4 border-t border-[var(--blue-200)] pt-3 text-[12px] text-[var(--ink-500)]">
                {src.credit}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
