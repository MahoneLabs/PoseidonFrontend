import { lazy, Suspense, useId, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { z } from 'zod'
import { Icon } from '@iconify/react'
import { LogoMark } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { useLandingStore } from '../state/useLandingStore'

const ParticleWaveCanvas = lazy(() => import('../scenes/ParticleWaveCanvas'))

const FOCUS_OPTIONS = ['Fisheries', 'Port & revenue', 'Command centre', 'Research'] as const
const TIME_OPTIONS = ['Morning', 'Afternoon', 'Evening'] as const

const WALKTHROUGH_POINTS = [
  'Plain-English ship questions, live on Nigerian waters',
  'Map, results list, and signal-gap lines linked together',
  'Clear sources and published 5 NM coastal rules',
  'One-click briefings ready to share as PDF',
]

const demoFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.'),
  organization: z.string().trim().min(2, 'Enter your agency or organization.'),
  email: z.string().trim().email('Enter a valid work email address.'),
  phone: z.string().trim().optional(),
  notes: z.string().trim().optional(),
})

type FormErrors = Partial<Record<'name' | 'organization' | 'email', string>>

export function DemoModal() {
  const open = useLandingStore((s) => s.demoModalOpen)
  const setOpen = useLandingStore((s) => s.setDemoModalOpen)

  const idPrefix = useId()
  const [name, setName] = useState('')
  const [organization, setOrganization] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [focusArea, setFocusArea] = useState<(typeof FOCUS_OPTIONS)[number]>('Fisheries')
  const [bestTime, setBestTime] = useState<(typeof TIME_OPTIONS)[number]>('Morning')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitted, setSubmitted] = useState(false)

  const resetForm = () => {
    setName('')
    setOrganization('')
    setEmail('')
    setPhone('')
    setFocusArea('Fisheries')
    setBestTime('Morning')
    setNotes('')
    setErrors({})
    setSubmitted(false)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (!nextOpen && submitted) {
      window.setTimeout(resetForm, 250)
    }
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const result = demoFormSchema.safeParse({ name, organization, email, phone, notes })
    if (!result.success) {
      const nextErrors: FormErrors = {}
      for (const issue of result.error.issues) {
        const key = issue.path[0]
        if (key === 'name' || key === 'organization' || key === 'email') {
          nextErrors[key] = issue.message
        }
      }
      setErrors(nextErrors)
      return
    }
    setErrors({})
    setSubmitted(true)
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          data-lenis-prevent
          className="fixed inset-0 z-50 bg-[var(--navy-900)]/75 backdrop-blur-sm"
        />
        <Dialog.Content
          data-lenis-prevent
          className="fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[calc(100vw-20px)] max-w-[880px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-[20px] border border-[var(--white)]/15 bg-[var(--white)] shadow-[var(--shadow-float)] focus:outline-none sm:rounded-[24px]"
        >
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* LEFT PANEL: Deep Navy + Live 3D Particle Wave Background */}
            <div className="relative overflow-hidden bg-[var(--navy-900)] p-5 text-[var(--white)] sm:p-8 md:col-span-5">
              {/* Live Three.js undulating particle wave background */}
              <div className="pointer-events-none absolute inset-0 opacity-85">
                <Suspense fallback={null}>
                  <ParticleWaveCanvas />
                </Suspense>
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[var(--navy-900)]/45"
              />

              <div className="relative z-10 flex h-full flex-col justify-between gap-6 sm:gap-8">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] border border-[var(--white)]/15 bg-[var(--navy-700)]/80 sm:h-12 sm:w-12">
                      <LogoMark size={28} variant="white" />
                    </div>

                    {/* Mobile close icon at the top-right corner beside the logo */}
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close request a demo modal"
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--white)]/20 bg-[var(--navy-900-glass)] text-[var(--white)] backdrop-blur-md transition-colors hover:bg-[var(--navy-700)] md:hidden"
                      >
                        <Icon icon={ICONS.x} width={18} height={18} aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>

                  <h2 className="mt-4 text-[22px] font-extrabold leading-[1.14] tracking-[-0.02em] text-[var(--white)] sm:mt-6 sm:text-[30px]">
                    See Poseidon watching your waters.
                  </h2>

                  <Dialog.Description className="mt-3 text-[14px] leading-relaxed text-[var(--blue-100)]/85">
                    A 30-minute walkthrough with the team, tailored to how your maritime unit works today.
                  </Dialog.Description>

                  <ul className="mt-5 space-y-2.5 text-[13px] text-[var(--blue-100)] sm:mt-7 sm:space-y-3.5">
                    {WALKTHROUGH_POINTS.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <span
                          className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--blue-600)] text-[var(--white)]"
                          aria-hidden="true"
                        >
                          <Icon icon={ICONS.check} width={12} height={12} />
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="font-mono text-[11px] text-[var(--blue-300)]/85">
                  Nigerian waters &middot; All times UTC
                </p>
              </div>
            </div>

            {/* RIGHT PANEL: Clean White Request-a-Demo Form */}
            <div className="relative bg-[var(--white)] p-5 sm:p-8 md:col-span-7">
              {/* Desktop close icon at top-right of white panel */}
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close request a demo modal"
                  className="absolute right-5 top-5 hidden h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--ink-500)] transition-colors hover:bg-[var(--blue-100)] hover:text-[var(--navy-900)] md:inline-flex"
                >
                  <Icon icon={ICONS.x} width={18} height={18} aria-hidden="true" />
                </button>
              </Dialog.Close>

              {submitted ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex min-h-[420px] flex-col items-center justify-center text-center"
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--success)] text-[var(--white)]">
                    <Icon icon={ICONS.check} width={24} height={24} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[22px] font-extrabold text-[var(--navy-900)]">
                    Demo request received
                  </h3>
                  <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-[var(--ink-600)]">
                    Thank you, <strong className="text-[var(--navy-900)]">{name}</strong>. We noted your {bestTime.toLowerCase()} call preference for <strong className="text-[var(--navy-900)]">{organization}</strong> ({focusArea}).
                  </p>
                  <p className="mt-2 font-mono text-[12px] text-[var(--ink-500)]">
                    {email}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenChange(false)}
                    className="mt-6 cursor-pointer rounded-full bg-[var(--navy-900)] px-6 py-2.5 text-[14px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--blue-600)]"
                  >
                    Back to Poseidon
                  </button>
                </div>
              ) : (
                <>
                  <p className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--blue-600)]">
                    <Icon icon={ICONS.shieldCheck} width={14} height={14} aria-hidden="true" />
                    Free, no commitment
                  </p>
                  <Dialog.Title className="mt-1 text-[24px] font-extrabold tracking-[-0.02em] text-[var(--navy-900)]">
                    Request a demo
                  </Dialog.Title>

                  <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                    {/* Row 1: Name & Organization */}
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`${idPrefix}-name`}
                          className="block text-[13px] font-bold text-[var(--ink-900)]"
                        >
                          Your name
                        </label>
                        <input
                          id={`${idPrefix}-name`}
                          type="text"
                          autoComplete="name"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value)
                            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }))
                          }}
                          placeholder="Adaeze Okafor"
                          aria-invalid={errors.name ? 'true' : 'false'}
                          className="mt-1.5 w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)]/70 focus:border-[var(--blue-500)] focus:outline-none"
                        />
                        {errors.name && (
                          <p role="alert" className="mt-1 text-[12px] font-semibold text-[var(--danger)]">
                            {errors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`${idPrefix}-org`}
                          className="block text-[13px] font-bold text-[var(--ink-900)]"
                        >
                          Agency or organization
                        </label>
                        <input
                          id={`${idPrefix}-org`}
                          type="text"
                          autoComplete="organization"
                          value={organization}
                          onChange={(e) => {
                            setOrganization(e.target.value)
                            if (errors.organization) {
                              setErrors((prev) => ({ ...prev, organization: undefined }))
                            }
                          }}
                          placeholder="Federal Dept. of Fisheries"
                          aria-invalid={errors.organization ? 'true' : 'false'}
                          className="mt-1.5 w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)]/70 focus:border-[var(--blue-500)] focus:outline-none"
                        />
                        {errors.organization && (
                          <p role="alert" className="mt-1 text-[12px] font-semibold text-[var(--danger)]">
                            {errors.organization}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Row 2: Work Email & Phone */}
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`${idPrefix}-email`}
                          className="block text-[13px] font-bold text-[var(--ink-900)]"
                        >
                          Work email
                        </label>
                        <input
                          id={`${idPrefix}-email`}
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value)
                            if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
                          }}
                          placeholder="you@agency.gov.ng"
                          aria-invalid={errors.email ? 'true' : 'false'}
                          className="mt-1.5 w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)]/70 focus:border-[var(--blue-500)] focus:outline-none"
                        />
                        {errors.email && (
                          <p role="alert" className="mt-1 text-[12px] font-semibold text-[var(--danger)]">
                            {errors.email}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`${idPrefix}-phone`}
                          className="block text-[13px] font-bold text-[var(--ink-900)]"
                        >
                          Phone / WhatsApp
                        </label>
                        <input
                          id={`${idPrefix}-phone`}
                          type="tel"
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0803 000 0000"
                          className="mt-1.5 w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)]/70 focus:border-[var(--blue-500)] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Focus area pills */}
                    <div>
                      <p className="text-[13px] font-bold text-[var(--ink-900)]">
                        What is your main focus?
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Main focus area">
                        {FOCUS_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setFocusArea(opt)}
                            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                              focusArea === opt
                                ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-[var(--white)]'
                                : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--ink-600)] hover:bg-[var(--blue-50)]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Best time pills */}
                    <div>
                      <p className="text-[13px] font-bold text-[var(--ink-900)]">
                        Best time for a call
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Best time for a call">
                        {TIME_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setBestTime(opt)}
                            className={`cursor-pointer rounded-full border px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                              bestTime === opt
                                ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-[var(--white)]'
                                : 'border-[var(--blue-200)] bg-[var(--white)] text-[var(--ink-600)] hover:bg-[var(--blue-50)]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Optional notes */}
                    <div>
                      <label
                        htmlFor={`${idPrefix}-notes`}
                        className="block text-[13px] font-bold text-[var(--ink-900)]"
                      >
                        Anything we should know? <span className="font-normal text-[var(--ink-500)]">(optional)</span>
                      </label>
                      <textarea
                        id={`${idPrefix}-notes`}
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. we monitor coastal trawlers off Lagos and need weekly briefings"
                        className="mt-1.5 w-full resize-none rounded-[12px] border border-[var(--blue-200)] bg-[var(--white)] px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)]/70 focus:border-[var(--blue-500)] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--navy-900)] py-3.5 text-[15px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--blue-600)]"
                    >
                      Request my demo
                      <Icon icon={ICONS.arrowRight} width={16} height={16} aria-hidden="true" />
                    </button>

                    <p className="text-center text-[12px] text-[var(--ink-500)]">
                      We&apos;ll only use your details to arrange your demo.
                    </p>
                  </form>
                </>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
