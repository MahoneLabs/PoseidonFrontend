import { lazy, Suspense, useId, useState } from 'react'
import { z } from 'zod'
import { Icon } from '@iconify/react'
import ctaOceanSurface from '../assets/images/cta-ocean-surface.jpg'
import { OceanTelemetryCanvas } from '../components/OceanTelemetryCanvas'
import { MagneticButton } from '../components/MagneticButton'
import { ICONS } from '../lib/icons'
import { useLandingStore } from '../state/useLandingStore'

const HeroOceanPhotoCanvas = lazy(() => import('../scenes/HeroOceanPhotoCanvas'))

const pilotEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter a work email address.')
    .email('Enter a valid email address (for example, analyst@nimasa.gov.ng).'),
})

export function Cta() {
  const emailId = useId()
  const errorId = useId()
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const setDemoModalOpen = useLandingStore((s) => s.setDemoModalOpen)

  const validate = (val: string) => {
    const result = pilotEmailSchema.safeParse({ email: val })
    if (!result.success) {
      return result.error.issues[0]?.message ?? 'Enter a valid email address.'
    }
    return null
  }

  const handleBlur = () => {
    setTouched(true)
    setError(validate(email))
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value
    setEmail(next)
    if (touched) setError(validate(next))
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setTouched(true)
    const msg = validate(email)
    setError(msg)
    if (!msg) setSubmitted(true)
  }

  return (
    <section
      id="cta"
      aria-labelledby="cta-heading"
      className="relative overflow-hidden bg-[var(--navy-900)] py-24 sm:py-32 text-[var(--white)]"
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
        <p className="section-label text-[var(--blue-300)]">Pilot Access</p>
        <h2
          id="cta-heading"
          className="mt-3 text-[34px] font-extrabold leading-[1.08] tracking-[-0.025em] text-[var(--white)] sm:text-[48px]"
        >
          See which vessels matter, and why.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-[var(--blue-100)]">
          Request pilot access for your maritime unit or explore the 90-second offline demonstration.
        </p>

        {/* Clean inline email form */}
        <div className="mx-auto mt-8 max-w-lg">
          {submitted ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-[var(--blue-300)]/30 bg-[var(--navy-900-card)] p-5 backdrop-blur-md"
            >
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--success)] text-[var(--white)]">
                <Icon icon={ICONS.check} width={18} height={18} aria-hidden="true" />
              </div>
              <p className="mt-2 text-[16px] font-bold">Pilot request recorded locally</p>
              <p className="mt-1 text-[13px] text-[var(--blue-100)]">
                Saved <span className="font-mono text-[var(--blue-300)]">{email}</span> for your Poseidon walkthrough.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <label htmlFor={emailId} className="sr-only">
                Work email for pilot access
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  id={emailId}
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={touched && error ? 'true' : 'false'}
                  aria-describedby={touched && error ? errorId : undefined}
                  placeholder="Enter your work email..."
                  className="flex-1 rounded-full border border-[var(--white)]/25 bg-[var(--white)] px-5 py-3.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)]"
                />
                <MagneticButton>
                  <button
                    type="submit"
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--blue-600)] px-6 py-3.5 text-[14px] font-semibold text-[var(--white)] shadow-[var(--shadow-float)] transition-colors hover:bg-[var(--navy-700)] sm:w-auto"
                  >
                    Get started
                    <Icon icon={ICONS.arrowRight} width={16} height={16} aria-hidden="true" />
                  </button>
                </MagneticButton>
              </div>
              {touched && error && (
                <p
                  id={errorId}
                  role="alert"
                  className="mt-2.5 text-left text-[13px] font-semibold text-[var(--warning-bg)] sm:pl-4"
                >
                  {error}
                </p>
              )}
            </form>
          )}

          <div className="mt-5">
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-[var(--blue-300)] transition-colors hover:text-[var(--white)]"
            >
              <Icon icon={ICONS.play} width={14} height={14} aria-hidden="true" />
              Request a demo walkthrough
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
