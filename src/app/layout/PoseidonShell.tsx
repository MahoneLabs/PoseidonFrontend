import { useEffect, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { LogoLockup, LogoMark } from '../../assets/Logo'
import { ErrorBoundary } from '../../components/ErrorBoundary'
import { ICONS } from '../../lib/icons'
import { usePlatformStore, type PoseidonDomain } from '../../state/usePlatformStore'
import { useVoiceSessionStore } from '../../state/useVoiceSessionStore'
import { stopSpeaking } from '../../hooks/useTapToSpeak'
import { showPoseidonToast } from '../../utils/toast'
import { SettingsModal } from '../components/SettingsModal'
import { SharedVoicePanel } from '../../voice/components/SharedVoicePanel'

interface PoseidonShellProps {
  domain: PoseidonDomain
  children: ReactNode
}

const DOMAIN_ITEMS: {
  id: PoseidonDomain
  label: string
  shortLabel: string
  path: string
  icon: (typeof ICONS)[keyof typeof ICONS]
  locked?: boolean
}[] = [
  {
    id: 'general',
    label: 'Ask Poseidon',
    shortLabel: 'Ask',
    path: '/workspace',
    icon: ICONS.search,
  },
  {
    id: 'marine',
    label: 'Marine',
    shortLabel: 'Marine',
    path: '/marine',
    icon: ICONS.ship,
  },
  {
    id: 'cyber',
    label: 'Cyber',
    shortLabel: 'Cyber',
    path: '/cyber',
    icon: ICONS.shieldCheck,
  },
  {
    id: 'airspace',
    label: 'Airspace',
    shortLabel: 'Airspace',
    path: '/airspace',
    icon: ICONS.lock,
    locked: true,
  },
]

/**
 * Shared multi-domain Poseidon Application Shell (Phase 1).
 * Provides consistent navigation, domain switcher, account/settings access,
 * and ErrorBoundary isolation across Ask Poseidon, Marine, Cyber, and Airspace.
 */
export function PoseidonShell({ domain, children }: PoseidonShellProps) {
  const navigate = useNavigate()
  const setActiveDomain = usePlatformStore((s) => s.setActiveDomain)
  const setSettingsOpen = usePlatformStore((s) => s.setSettingsOpen)
  const openVoicePanel = useVoiceSessionStore((s) => s.openPanel)
  const resetVoiceForDomainSwitch = useVoiceSessionStore((s) => s.resetForDomainSwitch)
  const plan = usePlatformStore((s) => s.plan)
  const user = usePlatformStore((s) => s.user)

  useEffect(() => {
    stopSpeaking()
    resetVoiceForDomainSwitch(domain)
    setActiveDomain(domain)
  }, [domain, resetVoiceForDomainSwitch, setActiveDomain])

  const handleSwitch = (item: (typeof DOMAIN_ITEMS)[number]) => {
    if (item.locked) {
      showPoseidonToast('info', 'Poseidon Airspace is locked and coming later.')
      navigate('/airspace')
      return
    }
    navigate(item.path)
  }

  return (
    <div className="fixed inset-0 flex flex-col overscroll-none bg-[var(--blue-50)] text-[var(--ink-900)]">
      {/* Unified Top Application Bar */}
      <header className="z-30 flex shrink-0 items-center justify-between gap-2 border-b border-[var(--blue-200)] bg-[var(--white)] px-3 py-2 sm:px-5 sm:py-2.5">
        {/* Left: Brand */}
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            to="/"
            aria-label="Poseidon home"
            className="hidden shrink-0 items-center rounded-lg focus-visible:outline-2 sm:inline-flex"
          >
            <LogoLockup variant="light" size={24} />
          </Link>
          <Link
            to="/"
            aria-label="Poseidon home"
            className="inline-flex shrink-0 items-center rounded-lg focus-visible:outline-2 sm:hidden"
          >
            <LogoMark size={22} variant="blue" />
          </Link>
        </div>

        {/* Center: Domain Switcher */}
        <nav
          aria-label="Poseidon workspaces"
          className="flex items-center gap-1 rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] p-1"
        >
          {DOMAIN_ITEMS.map((item) => {
            const active = domain === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitch(item)}
                aria-current={active ? 'page' : undefined}
                aria-disabled={item.locked ? true : undefined}
                className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors sm:px-3.5 sm:py-1.5 sm:text-[12.5px] ${
                  item.locked
                    ? active
                      ? 'bg-[var(--white)] text-[var(--ink-500)] shadow-xs'
                      : 'text-[var(--ink-500)]/75 hover:text-[var(--ink-600)]'
                    : active
                      ? 'bg-[var(--navy-900)] text-[var(--white)] shadow-xs'
                      : 'text-[var(--navy-700)] hover:bg-[var(--white)]'
                }`}
              >
                <Icon icon={item.icon} width={13} height={13} aria-hidden="true" />
                <span className="sm:hidden">{item.shortLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Right: Plan, Shared Voice & Account/Settings */}
        <div className="flex shrink-0 items-center gap-1.5">
          {domain !== 'airspace' && (
            <button
              type="button"
              onClick={() => openVoicePanel(domain)}
              aria-label="Open shared voice conversation"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-100)]"
            >
              <Icon icon={ICONS.mic} width={14} height={14} aria-hidden="true" />
              <span className="hidden sm:inline">Voice</span>
            </button>
          )}
          <span className="hidden rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-2.5 py-1 text-[11px] font-bold capitalize text-[var(--navy-700)] md:inline-flex">
            {plan}
          </span>
          {!user && (
            <button
              type="button"
              onClick={() => navigate(`/login?next=/${domain === 'general' ? 'workspace' : domain}`)}
              className="hidden cursor-pointer items-center rounded-full bg-[var(--blue-600)] px-3 py-1.5 text-[12px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] sm:inline-flex"
            >
              Sign in
            </button>
          )}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Workspace settings and account"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-50)]"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--navy-900)] text-[10px] font-extrabold text-[var(--white)]">
              {user ? user.name.slice(0, 2).toUpperCase() : 'PO'}
            </span>
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      {/* Active Domain Surface */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <ErrorBoundary
          title="Workspace view encountered an error"
          description="Try reloading this workspace or switching domains above."
        >
          {children}
        </ErrorBoundary>
      </main>

      <SettingsModal />
      <SharedVoicePanel />
    </div>
  )
}
