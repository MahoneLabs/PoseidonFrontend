import { Icon } from '@iconify/react'
import { ICONS } from '../lib/icons'
import { useToastStore } from '../utils/toast'

export function ToastViewport() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-4 right-4 z-[60] flex max-w-sm flex-col gap-2 print:hidden"
    >
      {toasts.map((toast) => {
        const tone =
          toast.kind === 'error'
            ? 'border-[var(--danger)] bg-[var(--white)] text-[var(--ink-900)]'
            : toast.kind === 'success'
              ? 'border-[var(--success)] bg-[var(--white)] text-[var(--ink-900)]'
              : 'border-[var(--blue-500)] bg-[var(--white)] text-[var(--ink-900)]'

        const dot =
          toast.kind === 'error'
            ? 'bg-[var(--danger)]'
            : toast.kind === 'success'
              ? 'bg-[var(--success)]'
              : 'bg-[var(--blue-500)]'

        return (
          <div
            key={toast.id}
            role="status"
            className={`animate-toast-enter flex items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-[13px] font-semibold shadow-[var(--shadow-float)] ${tone}`}
          >
            <div className="flex items-center gap-2.5">
              <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="cursor-pointer rounded p-1 text-[var(--ink-500)] hover:bg-[var(--blue-100)] hover:text-[var(--navy-900)]"
            >
              <Icon icon={ICONS.x} width={14} height={14} aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
