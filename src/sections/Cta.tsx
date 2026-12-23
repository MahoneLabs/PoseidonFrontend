import { lazy, Suspense } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import ctaOceanSurface from '../assets/images/cta-ocean-surface.jpg'
import { OceanTelemetryCanvas } from '../components/OceanTelemetryCanvas'
import { MagneticButton } from '../components/MagneticButton'
import { ICONS } from '../lib/icons'
import { useLandingStore } from '../state/useLandingStore'

const HeroOceanPhotoCanvas = lazy(() => import('../scenes/HeroOceanPhotoCanvas'))

export function Cta() {
  const navigate = useNavigate()
  const setDemoModalOpen = useLandingStore((s) => s.setDemoModalOpen)

  return (
    <section
      id="cta"
      aria-labelledby="cta-heading"
      className="relative overflow-hidden bg-[var(--navy-900)] py-16 text-[var(--white)] sm:py-24 lg:py-32"
    >
      {/* Live animated twilight ocean wave shader + static fallback */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <img
          src={ctaOceanSurface}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover opacity-60"
        />
        <Suspense fallback={null}>
          <HeroOceanPhotoCanvas
            imageSrc={ctaOceanSurface}
            hasShip={false}
            horizonY={0.96}
            anchorX={0.5}
            className="opacity-65"
          />
        </Suspense>
        <div className="absolute inset-0 bg-[var(--navy-900)]/65" />
      </div>

      {/* Calm animated ocean orbital lanes & drifting telemetry particles */}
      <OceanTelemetryCanvas variant="cta" />

      <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <p className="section-label text-[var(--blue-300)]">Ready to explore</p>
        <h2
          id="cta-heading"
          className="mt-3 text-[30px] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--white)] sm:text-[48px] sm:leading-[1.08]"
        >
          See which vessels matter, and why.
        </h2>
        <p className="mx-auto mt-3.5 max-w-xl text-[15px] leading-relaxed text-[var(--blue-100)] sm:mt-4 sm:text-[16px]">
          Open the Poseidon workspace to ask or speak questions about Nigerian waters, inspect
          vessel tracks on the map, and generate cited briefings in plain English.
        </p>

        <div className="mx-auto mt-7 flex w-full max-w-xs flex-col items-stretch justify-center gap-3 sm:mt-8 sm:max-w-none sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          <MagneticButton className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--blue-600)] px-7 py-3.5 text-[15px] font-semibold text-[var(--white)] shadow-[var(--shadow-float)] transition-colors hover:bg-[var(--navy-700)] sm:w-auto"
            >
              Get started
              <Icon icon={ICONS.arrowRight} width={17} height={17} aria-hidden="true" />
            </button>
          </MagneticButton>

          <MagneticButton strength={0.18} className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--white)]/25 bg-[var(--navy-900-glass)] px-7 py-3.5 text-[15px] font-semibold text-[var(--white)] backdrop-blur-md transition-colors hover:border-[var(--white)]/50 hover:bg-[var(--navy-700)]/70 sm:w-auto"
            >
              <Icon icon={ICONS.play} width={15} height={15} aria-hidden="true" />
              Request a demo
            </button>
          </MagneticButton>
        </div>
      </div>
    </section>
  )
}
