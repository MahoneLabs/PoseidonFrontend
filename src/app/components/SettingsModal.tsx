import * as Dialog from '@radix-ui/react-dialog'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { ICONS } from '../../lib/icons'
import { useLogoutMutation } from '../../services/mutations/auth'
import { usePlatformStore } from '../../state/usePlatformStore'
import { showPoseidonToast } from '../../utils/toast'

export function SettingsModal() {
  const navigate = useNavigate()
  const open = usePlatformStore((s) => s.settingsOpen)
  const setOpen = usePlatformStore((s) => s.setSettingsOpen)
  const user = usePlatformStore((s) => s.user)
  const plan = usePlatformStore((s) => s.plan)
  const entitlements = usePlatformStore((s) => s.entitlements)
  const resetTour = usePlatformStore((s) => s.resetTour)
  const signOut = usePlatformStore((s) => s.signOut)
  const { logoutMutationAsync } = useLogoutMutation()

  const handleReplayTour = () => {
    resetTour()
    setOpen(false)
    navigate('/onboarding')
  }

  const handleSignOut = async () => {
    try {
      await logoutMutationAsync()
    } catch {
      // Clear local session state even if backend logout endpoint is unreachable
    } finally {
      signOut()
      showPoseidonToast('info', 'Signed out of Poseidon.')
      navigate('/login')
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--navy-900)]/70 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[88dvh] w-[calc(100vw-24px)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[20px] border border-[var(--blue-200)] bg-[var(--white)] p-5 shadow-[var(--shadow-float)] focus:outline-none sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--blue-200)] pb-3">
            <div>
              <Dialog.Title className="text-[17px] font-extrabold text-[var(--navy-900)]">
                Workspace Settings
              </Dialog.Title>
              <Dialog.Description className="text-[12.5px] text-[var(--ink-500)]">
                Account, plan entitlements, and onboarding controls.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close settings"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--blue-200)] text-[var(--ink-600)] hover:bg-[var(--blue-50)]"
              >
                <Icon icon={ICONS.x} width={16} height={16} aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="mt-4 space-y-4">
            {/* Account Summary */}
            <div className="rounded-[14px] border border-[var(--blue-200)] bg-[var(--blue-50)]/70 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-500)]">
                Session &amp; Plan
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold text-[var(--navy-900)]">
                    {user ? user.name : 'Guest Preview'}
                  </p>
                  <p className="truncate text-[12px] text-[var(--ink-600)]">
                    {user ? user.email : 'Shared sign-in connects in Phase 2'}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--navy-900)] px-2.5 py-1 text-[11px] font-bold capitalize text-[var(--white)]">
                  {plan}
                </span>
              </div>
            </div>

            {/* Domain Access Overview */}
            <div className="rounded-[14px] border border-[var(--blue-200)] bg-[var(--white)] p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-500)]">
                Domain Access
              </p>
              <ul className="mt-2.5 space-y-2 text-[13px]">
                <li className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--navy-900)]">Ask Poseidon (General)</span>
                  <span className="rounded-full bg-[var(--blue-100)] px-2 py-0.5 text-[11px] font-semibold text-[var(--navy-700)]">
                    {entitlements.general ? 'Active' : 'Restricted'}
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--navy-900)]">Poseidon Marine</span>
                  <span className="rounded-full bg-[var(--blue-100)] px-2 py-0.5 text-[11px] font-semibold text-[var(--navy-700)]">
                    {entitlements.marine ? 'Active' : 'Restricted'}
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--navy-900)]">Poseidon Cyber</span>
                  <span className="rounded-full bg-[var(--blue-100)] px-2 py-0.5 text-[11px] font-semibold text-[var(--navy-700)]">
                    {entitlements.cyberPreview ? 'Preview' : 'Restricted'}
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--ink-500)]">Poseidon Airspace</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--blue-50)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-500)]">
                    <Icon icon={ICONS.lock} width={11} height={11} aria-hidden="true" />
                    Locked
                  </span>
                </li>
              </ul>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={handleReplayTour}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-4 py-2 text-[13px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-50)]"
              >
                <Icon icon={ICONS.compass} width={15} height={15} aria-hidden="true" />
                Replay first-visit tour
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex cursor-pointer items-center justify-center rounded-full border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-4 py-2 text-[13px] font-semibold text-[var(--danger)] transition-colors hover:bg-[var(--danger)]/15"
                >
                  Sign out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    navigate('/login')
                  }}
                  className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] px-4 py-2 text-[13px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)]"
                >
                  Sign in
                </button>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
