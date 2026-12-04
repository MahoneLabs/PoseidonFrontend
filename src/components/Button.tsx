import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost-dark'
  size?: 'sm' | 'md' | 'lg'
  children: ReactNode
}

/**
 * Poseidon Button:
 * - Primary uses var(--blue-600) with white text (passes WCAG AA contrast).
 * - Never puts white text on var(--blue-500).
 */
export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const sizeClasses = {
    sm: 'px-3.5 py-2 text-[13px] gap-1.5',
    md: 'px-5 py-2.5 text-[14px] gap-2',
    lg: 'px-6 py-3.5 text-[15px] gap-2.5',
  }[size]

  const variantClasses = {
    primary:
      'bg-[var(--blue-600)] text-[var(--white)] hover:bg-[var(--navy-700)] shadow-[var(--shadow-card)]',
    secondary:
      'bg-[var(--white)] text-[var(--navy-700)] border border-[var(--blue-200)] hover:bg-[var(--blue-100)]',
    'ghost-dark':
      'bg-[var(--navy-900-glass)] text-[var(--white)] border border-[var(--blue-300)]/40 hover:bg-[var(--navy-700)]/80 backdrop-blur-md',
  }[variant]

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-[12px] font-semibold transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${variantClasses} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
