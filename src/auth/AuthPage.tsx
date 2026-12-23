import { useId, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { Icon } from '@iconify/react'
import bgImage from '../assets/images/bgImage.png'
import { LogoLockup } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { authService } from '../services'
import {
  useEmailResendMutation,
  useEmailVerifyMutation,
  useForgotPasswordMutation,
  useLoginMutation,
  useRegisterMutation,
  useResetPasswordMutation,
} from '../services/mutations/auth'
import type { AuthUserDto } from '../services/types'
import { getApiErrorMessage } from '../services/utils'
import { usePlatformStore } from '../state/usePlatformStore'
import { showPoseidonToast } from '../utils/toast'
import { isCyberCampaignReturn, validateReturnRoute } from './utils/returnRoute'

type AuthStep = 'entry' | 'login' | 'register' | 'verify' | 'forgot' | 'reset'

const emailSchema = z.string().trim().email('Enter a valid email address.')
const passwordSchema = z.string().min(12, 'Password must be at least 12 characters.')
const firstNameSchema = z.string().trim().min(1, 'Enter your first name.')
const lastNameSchema = z.string().trim().min(1, 'Enter your last name.')
const tokenSchema = z.string().trim().min(4, 'Enter the token from your email.')

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.4 7.3 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.3 2.6 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z"
      />
    </svg>
  )
}

function AppleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
      <path d="M16.7 12.6c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.2.8-.7 0-1.7-.7-2.8-.7-1.4 0-2.7.8-3.5 2.1-1.5 2.6-.4 6.4 1.1 8.5.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 1.9-1 2.6-2.1.8-1.2 1.2-2.4 1.2-2.4-.1 0-2.5-1-2.5-3.4ZM14.6 6.3c.6-.7 1-1.7.9-2.7-.9 0-2 .6-2.6 1.3-.6.7-1.1 1.7-.9 2.7 1 .1 2-.5 2.6-1.3Z" />
    </svg>
  )
}

interface PasswordFieldProps {
  id: string
  label: string
  placeholder: string
  autoComplete: string
  value: string
  onChange: (value: string) => void
  showPassword: boolean
  onToggleShow: () => void
  hasError?: boolean
}

function PasswordField({
  id,
  label,
  placeholder,
  autoComplete,
  value,
  onChange,
  showPassword,
  onToggleShow,
  hasError,
}: PasswordFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={showPassword ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-required="true"
          aria-invalid={hasError}
          className="w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 py-2.5 pl-3.5 pr-10 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-600)] focus:bg-[var(--white)] focus:outline-none"
        />
        <button
          type="button"
          onClick={onToggleShow}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          aria-pressed={showPassword}
          className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-500)] transition-colors hover:bg-[var(--blue-100)] hover:text-[var(--navy-900)]"
        >
          <Icon icon={showPassword ? ICONS.eyeOff : ICONS.eye} width={16} height={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

/**
 * Shared Poseidon Authentication Screen (Phase 2).
 * Matches the centered card layout over `src/assets/images/bgImage.png`
 * while maintaining Poseidon's navy/blue design tokens and `/api/v1/auth/*` contracts.
 */
export function AuthPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const emailId = useId()
  const firstNameId = useId()
  const lastNameId = useId()
  const passwordId = useId()
  const tokenId = useId()

  const rawNext = searchParams.get('next') ?? searchParams.get('returnTo')
  const returnTo = validateReturnRoute(rawNext, '/workspace')
  const isCyberCampaign = isCyberCampaignReturn(returnTo)

  const setUser = usePlatformStore((s) => s.setUser)
  const setEntitlements = usePlatformStore((s) => s.setEntitlements)
  const tourCompleted = usePlatformStore((s) => s.tourCompleted)

  const { loginMutationAsync, loginIsPending } = useLoginMutation()
  const { registerMutationAsync, registerIsPending } = useRegisterMutation()
  const { emailVerifyMutationAsync, emailVerifyIsPending } = useEmailVerifyMutation()
  const { emailResendMutationAsync, emailResendIsPending } = useEmailResendMutation()
  const { forgotPasswordMutationAsync, forgotPasswordIsPending } = useForgotPasswordMutation()
  const { resetPasswordMutationAsync, resetPasswordIsPending } = useResetPasswordMutation()

  const [step, setStep] = useState<AuthStep>('entry')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [token, setToken] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const isBusy =
    loginIsPending ||
    registerIsPending ||
    emailVerifyIsPending ||
    emailResendIsPending ||
    forgotPasswordIsPending ||
    resetPasswordIsPending

  const finishAuthenticatedSession = (userDto?: AuthUserDto | null) => {
    if (userDto) {
      setUser({
        id: userDto.id,
        name: userDto.full_name,
        email: userDto.email,
        provider: userDto.provider ?? 'email',
      })
      if (userDto.entitlements) {
        setEntitlements(userDto.entitlements)
      }
    }

    if (isCyberCampaign) {
      navigate('/cyber', { replace: true })
      return
    }
    const completed = Boolean(userDto?.tour_completed ?? tourCompleted)
    navigate(completed ? returnTo : '/plans', { replace: true })
  }

  const handleGoogleLogin = () => {
    setServerError(null)
    window.location.assign(authService.getGoogleLoginUrl(returnTo))
  }

  const handleAppleLogin = () => {
    showPoseidonToast(
      'info',
      'Apple sign-in is not yet enabled on the backend. Use Google or email sign-in.',
    )
  }

  const handleEmailEntry = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFieldError(null)
    setServerError(null)
    const parsed = emailSchema.safeParse(email)
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? 'Enter a valid email address.')
      return
    }
    setEmail(parsed.data)
    setStep('login')
  }

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFieldError(null)
    setServerError(null)
    const parsedEmail = emailSchema.safeParse(email)
    if (!parsedEmail.success) {
      setFieldError(parsedEmail.error.issues[0]?.message ?? 'Enter a valid email address.')
      return
    }
    if (!password) {
      setFieldError('Enter your password.')
      return
    }

    try {
      const res = await loginMutationAsync({ email: parsedEmail.data, password })
      if (!res?.data) {
        setServerError('Sign-in did not return an active user session.')
        return
      }
      finishAuthenticatedSession(res.data)
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Invalid email or password. Please retry.'))
    }
  }

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFieldError(null)
    setServerError(null)

    const firstRes = firstNameSchema.safeParse(firstName)
    if (!firstRes.success) {
      setFieldError(firstRes.error.issues[0]?.message ?? 'Enter your first name.')
      return
    }
    const lastRes = lastNameSchema.safeParse(lastName)
    if (!lastRes.success) {
      setFieldError(lastRes.error.issues[0]?.message ?? 'Enter your last name.')
      return
    }
    const emailRes = emailSchema.safeParse(email)
    if (!emailRes.success) {
      setFieldError(emailRes.error.issues[0]?.message ?? 'Enter a valid email address.')
      return
    }
    const passRes = passwordSchema.safeParse(password)
    if (!passRes.success) {
      setFieldError(passRes.error.issues[0]?.message ?? 'Password must be at least 8 characters.')
      return
    }

    try {
      await registerMutationAsync({
        full_name: `${firstRes.data} ${lastRes.data}`,
        email: emailRes.data,
        password: passRes.data,
      })
      setStep('verify')
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Registration failed. Please retry.'))
    }
  }

  const handleVerifyEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFieldError(null)
    setServerError(null)

    const tokenRes = tokenSchema.safeParse(token)
    if (!tokenRes.success) {
      setFieldError(tokenRes.error.issues[0]?.message ?? 'Enter your verification token.')
      return
    }
    if (!password) {
      setFieldError('Enter your password to complete verification.')
      return
    }

    try {
      const res = await emailVerifyMutationAsync({ token: tokenRes.data, password })
      if (res?.data?.email) {
        finishAuthenticatedSession(res.data)
      } else {
        setStep('login')
      }
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Verification failed. Check your token and retry.'))
    }
  }

  const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFieldError(null)
    setServerError(null)

    const emailRes = emailSchema.safeParse(email)
    if (!emailRes.success) {
      setFieldError(emailRes.error.issues[0]?.message ?? 'Enter a valid email address.')
      return
    }

    try {
      await forgotPasswordMutationAsync({ email: emailRes.data })
      setStep('reset')
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Could not start password reset.'))
    }
  }

  const handleResetPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFieldError(null)
    setServerError(null)

    const tokenRes = tokenSchema.safeParse(token)
    if (!tokenRes.success) {
      setFieldError(tokenRes.error.issues[0]?.message ?? 'Enter your reset token.')
      return
    }
    const passRes = passwordSchema.safeParse(password)
    if (!passRes.success) {
      setFieldError(passRes.error.issues[0]?.message ?? 'Password must be at least 8 characters.')
      return
    }

    try {
      await resetPasswordMutationAsync({ token: tokenRes.data, password: passRes.data })
      setToken('')
      setStep('login')
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Password reset failed. Check your token and retry.'))
    }
  }

  const headingByStep: Record<AuthStep, { title: string; subtitle: string }> = {
    entry: { title: 'Looking for insights?', subtitle: 'Sign in to get started.' },
    login: { title: 'Welcome back', subtitle: `Sign in as ${email}` },
    register: { title: 'Create your account', subtitle: 'One Poseidon account across every domain.' },
    verify: { title: 'Verify your email', subtitle: `Enter the verification token sent to ${email}.` },
    forgot: { title: 'Reset your password', subtitle: 'We will email you a password reset token.' },
    reset: { title: 'Set a new password', subtitle: 'Enter your reset token and new password.' },
  }

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[var(--navy-900)]">
      {/* Full-bleed background classroom photograph with subtle navy readability tint */}
      <img
        src={bgImage}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[var(--navy-900)]/45"
      />

      {/* Top-left Poseidon Brand Header */}
      <header className="relative z-10 flex items-center justify-between px-4 py-4 sm:px-8 sm:py-6">
        <Link
          to="/"
          aria-label="Back to Poseidon home"
          className="inline-flex items-center rounded-xl bg-[var(--navy-900-glass)] px-3 py-1.5 backdrop-blur-md transition-opacity hover:opacity-90 focus-visible:outline-2"
        >
          <LogoLockup variant="dark" size={26} />
        </Link>

        {isCyberCampaign && (
          <span className="rounded-full border border-[var(--white)]/20 bg-[var(--navy-900-glass)] px-3 py-1 text-[11.5px] font-semibold text-[var(--blue-100)] backdrop-blur-md">
            Poseidon Cyber Preview
          </span>
        )}
      </header>

      {/* Centered White Auth Card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-10 pt-2">
        <div className="w-full max-w-[400px] rounded-[24px] border border-[var(--blue-200)] bg-[var(--white)] p-6 shadow-[var(--shadow-float)] sm:p-8">
          <div className="text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--ink-500)]">
              Poseidon
            </p>
            <h1 className="mt-2 text-[25px] font-extrabold leading-tight tracking-[-0.025em] text-[var(--navy-900)] sm:text-[28px]">
              {headingByStep[step].title}
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--ink-600)]">
              {headingByStep[step].subtitle}
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mt-4 rounded-[12px] border border-[var(--danger)]/30 bg-[var(--danger)]/8 p-3 text-left text-[12.5px] text-[var(--ink-900)]"
            >
              <p className="font-semibold text-[var(--danger)]">Request could not be completed</p>
              <p className="mt-0.5 text-[var(--ink-600)]">{serverError}</p>
            </div>
          )}

          {step === 'entry' && (
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--navy-900)] transition-colors hover:bg-[var(--blue-50)]"
              >
                <GoogleMark />
                <span>Continue with Google</span>
              </button>

              <button
                type="button"
                onClick={handleAppleLogin}
                className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--navy-900)] transition-colors hover:bg-[var(--blue-50)]"
              >
                <AppleMark />
                <span>Continue with Apple</span>
              </button>

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-[var(--blue-200)]" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-[var(--white)] px-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--ink-500)]">
                    Or
                  </span>
                </div>
              </div>

              <form onSubmit={handleEmailEntry} noValidate className="space-y-3">
                <div>
                  <label htmlFor={emailId} className="sr-only">
                    Email address
                  </label>
                  <input
                    id={emailId}
                    type="email"
                    autoComplete="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (fieldError) setFieldError(null)
                    }}
                    aria-required="true"
                    aria-invalid={Boolean(fieldError)}
                    aria-describedby={fieldError ? `${emailId}-error` : undefined}
                    className="w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-600)] focus:bg-[var(--white)] focus:outline-none"
                  />
                  {fieldError && (
                    <p id={`${emailId}-error`} role="alert" className="mt-1 text-[12px] text-[var(--danger)]">
                      {fieldError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--blue-600)] px-4 py-3 text-[14px] font-semibold text-[var(--white)] shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--navy-700)]"
                >
                  Continue with email
                </button>
              </form>
            </div>
          )}

          {step === 'login' && (
            <form onSubmit={handleLogin} noValidate className="mt-5 space-y-3">
              <PasswordField
                id={passwordId}
                label="Password"
                placeholder="Password"
                autoComplete="current-password"
                value={password}
                onChange={(val) => {
                  setPassword(val)
                  if (fieldError) setFieldError(null)
                }}
                showPassword={showPassword}
                onToggleShow={() => setShowPassword((v) => !v)}
                hasError={Boolean(fieldError)}
              />
              {fieldError && (
                <p role="alert" className="-mt-1 text-[12px] text-[var(--danger)]">
                  {fieldError}
                </p>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="flex w-full cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] px-4 py-3 text-[14px] font-semibold text-[var(--white)] shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loginIsPending ? 'Signing in…' : 'Sign in'}
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    setStep('register')
                    setFieldError(null)
                    setServerError(null)
                  }}
                  className="cursor-pointer font-semibold text-[var(--blue-600)] hover:text-[var(--navy-700)]"
                >
                  Create account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep('forgot')
                    setFieldError(null)
                    setServerError(null)
                  }}
                  className="cursor-pointer font-semibold text-[var(--ink-600)] hover:text-[var(--navy-900)]"
                >
                  Forgot password?
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep('entry')
                  setPassword('')
                  setFieldError(null)
                  setServerError(null)
                }}
                className="block w-full cursor-pointer pt-1 text-center text-[11.5px] font-semibold text-[var(--ink-500)] hover:text-[var(--navy-900)]"
              >
                Use another sign-in method
              </button>
            </form>
          )}

          {step === 'register' && (
            <form onSubmit={handleRegister} noValidate className="mt-5 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={firstNameId} className="sr-only">
                    First name
                  </label>
                  <input
                    id={firstNameId}
                    type="text"
                    autoComplete="given-name"
                    placeholder="First name"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value)
                      if (fieldError) setFieldError(null)
                    }}
                    className="w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-600)] focus:bg-[var(--white)] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor={lastNameId} className="sr-only">
                    Last name
                  </label>
                  <input
                    id={lastNameId}
                    type="text"
                    autoComplete="family-name"
                    placeholder="Last name"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value)
                      if (fieldError) setFieldError(null)
                    }}
                    className="w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-600)] focus:bg-[var(--white)] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor={emailId} className="sr-only">
                  Email address
                </label>
                <input
                  id={emailId}
                  type="email"
                  autoComplete="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (fieldError) setFieldError(null)
                  }}
                  className="w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-600)] focus:bg-[var(--white)] focus:outline-none"
                />
              </div>
              <PasswordField
                id={passwordId}
                label="Password"
                placeholder="Password (12+ characters)"
                autoComplete="new-password"
                value={password}
                onChange={(val) => {
                  setPassword(val)
                  if (fieldError) setFieldError(null)
                }}
                showPassword={showPassword}
                onToggleShow={() => setShowPassword((v) => !v)}
                hasError={Boolean(fieldError)}
              />
              {fieldError && (
                <p role="alert" className="text-[12px] text-[var(--danger)]">
                  {fieldError}
                </p>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="flex w-full cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] px-4 py-3 text-[14px] font-semibold text-[var(--white)] shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {registerIsPending ? 'Creating account…' : 'Create account'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('login')
                  setFieldError(null)
                  setServerError(null)
                }}
                className="block w-full cursor-pointer pt-1 text-center text-[12px] font-semibold text-[var(--blue-600)] hover:text-[var(--navy-700)]"
              >
                Already have an account? Sign in
              </button>
            </form>
          )}

          {step === 'verify' && (
            <form onSubmit={handleVerifyEmail} noValidate className="mt-5 space-y-3">
              <div>
                <label htmlFor={tokenId} className="sr-only">
                  Verification token
                </label>
                <input
                  id={tokenId}
                  type="text"
                  placeholder="Verification token"
                  value={token}
                  onChange={(e) => {
                    setToken(e.target.value)
                    if (fieldError) setFieldError(null)
                  }}
                  className="w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-600)] focus:bg-[var(--white)] focus:outline-none"
                />
              </div>
              <PasswordField
                id={passwordId}
                label="Confirm your password"
                placeholder="Confirm your password"
                autoComplete="current-password"
                value={password}
                onChange={(val) => {
                  setPassword(val)
                  if (fieldError) setFieldError(null)
                }}
                showPassword={showPassword}
                onToggleShow={() => setShowPassword((v) => !v)}
                hasError={Boolean(fieldError)}
              />
              {fieldError && (
                <p role="alert" className="text-[12px] text-[var(--danger)]">
                  {fieldError}
                </p>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="flex w-full cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] px-4 py-3 text-[14px] font-semibold text-[var(--white)] shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {emailVerifyIsPending ? 'Verifying…' : 'Verify & continue'}
              </button>

              <div className="flex items-center justify-between pt-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => setStep('login')}
                  className="cursor-pointer font-semibold text-[var(--ink-600)] hover:text-[var(--navy-900)]"
                >
                  Back to sign in
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void emailResendMutationAsync({ email })}
                  className="cursor-pointer font-semibold text-[var(--blue-600)] hover:text-[var(--navy-700)]"
                >
                  {emailResendIsPending ? 'Sending…' : 'Resend email'}
                </button>
              </div>
            </form>
          )}

          {step === 'forgot' && (
            <form onSubmit={handleForgotPassword} noValidate className="mt-5 space-y-3">
              <div>
                <label htmlFor={emailId} className="sr-only">
                  Email address
                </label>
                <input
                  id={emailId}
                  type="email"
                  autoComplete="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (fieldError) setFieldError(null)
                  }}
                  className="w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-600)] focus:bg-[var(--white)] focus:outline-none"
                />
                {fieldError && (
                  <p role="alert" className="mt-1 text-[12px] text-[var(--danger)]">
                    {fieldError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="flex w-full cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] px-4 py-3 text-[14px] font-semibold text-[var(--white)] shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {forgotPasswordIsPending ? 'Sending…' : 'Send reset token'}
              </button>

              <button
                type="button"
                onClick={() => setStep('login')}
                className="block w-full cursor-pointer pt-1 text-center text-[12px] font-semibold text-[var(--ink-600)] hover:text-[var(--navy-900)]"
              >
                Back to sign in
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleResetPassword} noValidate className="mt-5 space-y-3">
              <div>
                <label htmlFor={tokenId} className="sr-only">
                  Reset token
                </label>
                <input
                  id={tokenId}
                  type="text"
                  placeholder="Reset token"
                  value={token}
                  onChange={(e) => {
                    setToken(e.target.value)
                    if (fieldError) setFieldError(null)
                  }}
                  className="w-full rounded-[12px] border border-[var(--blue-200)] bg-[var(--blue-50)]/50 px-3.5 py-2.5 text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-600)] focus:bg-[var(--white)] focus:outline-none"
                />
              </div>
              <PasswordField
                id={passwordId}
                label="New password"
                placeholder="New password (8+ characters)"
                autoComplete="new-password"
                value={password}
                onChange={(val) => {
                  setPassword(val)
                  if (fieldError) setFieldError(null)
                }}
                showPassword={showPassword}
                onToggleShow={() => setShowPassword((v) => !v)}
                hasError={Boolean(fieldError)}
              />
              {fieldError && (
                <p role="alert" className="text-[12px] text-[var(--danger)]">
                  {fieldError}
                </p>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="flex w-full cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] px-4 py-3 text-[14px] font-semibold text-[var(--white)] shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {resetPasswordIsPending ? 'Updating…' : 'Reset password'}
              </button>
            </form>
          )}

          <p className="mt-5 text-center text-[11px] leading-relaxed text-[var(--ink-500)]">
            One Poseidon account across Ask Poseidon, Marine, and Cyber.
          </p>
        </div>
      </main>

      <footer className="relative z-10 px-4 py-3 text-center text-[11px] text-[var(--blue-100)]/80">
        <span className="inline-flex items-center gap-1.5">
          <Icon icon={ICONS.shieldCheck} width={13} height={13} aria-hidden="true" />
          MahoneLabs · Poseidon Intelligence Platform
        </span>
      </footer>
    </div>
  )
}
