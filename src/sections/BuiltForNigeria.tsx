import { useState } from 'react'
import { Icon } from '@iconify/react'
import nigeriaPortAerial from '../assets/images/nigeria-port-aerial.jpg'
import { ICONS } from '../lib/icons'
import { NIGERIAN_PLACES } from '../assets/nigeriaGeo'

const PILLARS = [
  {
    icon: ICONS.server,
    title: 'Hosted in Nigeria',
    body: 'Deployable on Galaxy Backbone or a Lagos data centre for national agencies.',
  },
  {
    icon: ICONS.scale,
    title: 'Nigerian law built in',
    body: 'Enforces the 5 NM artisanal inshore corridor from Sea Fisheries Regulations 1992.',
  },
  {
    icon: ICONS.lock,
    title: 'NDPA 2023 aligned',
    body: 'Read-only analytical endpoints with no crew or personal owner details exposed.',
  },
  {
    icon: ICONS.wifiOff,
    title: 'Works offline',
    body: 'Bundled Natural Earth coastlines, self-hosted fonts, and fixture replay need no live Wi-Fi.',
  },
]

export function BuiltForNigeria() {
  const [selectedPort, setSelectedPort] = useState('lagos')
  const portObj = NIGERIAN_PLACES.find((p) => p.id === selectedPort) ?? NIGERIAN_PLACES[0]

  return (
    <section
      id="nigeria"
      aria-labelledby="nigeria-heading"
      className="border-t border-[var(--blue-200)] bg-[var(--blue-50)] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left: Real West African Deep-Sea Port Photograph */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-card)]">
              <img
                src={nigeriaPortAerial}
                alt="Aerial view of a West African deep-sea container port and Atlantic coastline"
                loading="lazy"
                className="h-[320px] w-full object-cover sm:h-[380px]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--blue-200)] bg-[var(--navy-900)] px-4 py-3 text-[var(--white)]">
                <div>
                  <p className="font-mono text-[12px] text-[var(--blue-300)]">
                    {portObj.name} • {portObj.lat.toFixed(2)}°N, {portObj.lon.toFixed(2)}°E
                  </p>
                  <p className="text-[14px] font-bold">{portObj.role}</p>
                </div>
                <span className="rounded-full border border-[var(--white)]/20 bg-[var(--navy-700)] px-3 py-1 text-[12px] font-semibold">
                  Offline-ready
                </span>
              </div>
            </div>

            {/* 9 Nigerian maritime hubs selector */}
            <div
              className="mt-4 flex flex-wrap gap-1.5"
              role="group"
              aria-label="Nigerian maritime ports and terminals covered"
            >
              {NIGERIAN_PLACES.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => setSelectedPort(place.id)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors ${
                    selectedPort === place.id
                      ? 'border-[var(--blue-600)] bg-[var(--blue-600)] text-[var(--white)]'
                      : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--navy-700)] hover:bg-[var(--blue-100)]'
                  }`}
                >
                  {place.name}
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-[12px] text-[var(--ink-500)]">
              EEZ boundary is indicative, not a legal boundary.
            </p>
          </div>

          {/* Right: Straightforward Nigerian Deployment Pillars */}
          <div className="lg:col-span-6">
            <p className="section-label">Built for Nigeria</p>
            <h2
              id="nigeria-heading"
              className="mt-2.5 text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--navy-900)] sm:text-[38px]"
            >
              Built for Nigerian waters and agencies.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-600)]">
              Built for NIMASA analysts, fisheries officers, command centres, offshore operators, and maritime researchers working across Lagos, Bonny, Escravos, and Calabar.
            </p>

            <ul className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {PILLARS.map((item) => (
                <li
                  key={item.title}
                  className="rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] p-4 shadow-[var(--shadow-card)]"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--blue-100)] text-[var(--navy-700)]">
                    <Icon icon={item.icon} width={16} height={16} aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 text-[15px] font-bold text-[var(--navy-900)]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-600)]">
                    {item.body}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
