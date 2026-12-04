import type { ReactNode } from 'react'

interface ChipProps {
  children: ReactNode
  variant?: 'default' | 'dark' | 'warning' | 'success' | 'mono'
  className?: string
}

export function Chip({ children, variant = 'default', className = '' }: ChipProps) {
  const variantClasses = {
    default: 'bg-[var(--blue-100)] text-[var(--navy-700)] border border-[var(--blue-200)]',
    dark: 'bg-[var(--navy-900-glass)] text-[var(--blue-300)] border border-[var(--blue-500)]/35 backdrop-blur-md',
    warning: 'bg-[var(--warning-bg)] text-[var(--warning-fg)] border border-[var(--warning-fg)]/25',
    success: 'bg-[var(--blue-100)] text-[var(--success)] border border-[var(--success)]/30',
    mono: 'bg-[var(--blue-100)] text-[var(--navy-700)] border border-[var(--blue-200)] font-mono',
  }[variant]

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold leading-none ${variantClasses} ${className}`}
    >
      {children}
    </span>
  )
}
