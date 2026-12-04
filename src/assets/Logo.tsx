import { useId } from 'react'

interface LogoMarkProps {
  size?: number
  className?: string
}

/**
 * Poseidon logo mark: rounded square in blue gradient with white trident over a light-blue wave.
 * Uses CSS custom properties for gradient and stroke colours (no hard-coded hex values).
 */
export function LogoMark({ size = 32, className = '' }: LogoMarkProps) {
  const gradId = useId()
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--logo-grad-start)" />
          <stop offset="100%" stopColor="var(--logo-grad-end)" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradId})`} />
      <path
        d="M32 13L27.5 19.5H30V35.5C25.5 34.8 22.5 31.4 22.5 26.8V21.5H25L20.5 15L16 21.5H18.5V26.8C18.5 33.8 23.8 39.2 30 39.8V44.5C30 45.6 30.9 46.5 32 46.5C33.1 46.5 34 45.6 34 44.5V39.8C40.2 39.2 45.5 33.8 45.5 26.8V21.5H48L43.5 15L39 21.5H41.5V26.8C41.5 31.4 38.5 34.8 34 35.5V19.5H36.5L32 13Z"
        fill="var(--white)"
      />
      <path
        d="M15 51C18.5 47.8 21.5 47.8 25 51C28.5 54.2 31.5 54.2 35 51C38.5 47.8 41.5 47.8 45 51C46.8 52.6 48.2 53 49.5 52.4"
        stroke="var(--blue-300)"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

interface LogoLockupProps {
  variant?: 'dark' | 'light'
  showTagline?: boolean
  size?: number
}

export function LogoLockup({
  variant = 'dark',
  showTagline = false,
  size = 32,
}: LogoLockupProps) {
  const isDark = variant === 'dark'
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <LogoMark size={size} className="shrink-0" />
      <span className="flex flex-col leading-none">
        <span
          className="text-[18px] font-extrabold tracking-[0.12em]"
          style={{ color: isDark ? 'var(--white)' : 'var(--navy-700)' }}
        >
          POSEIDON
        </span>
        {showTagline && (
          <span
            className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.16em]"
            style={{ color: isDark ? 'var(--blue-300)' : 'var(--ink-500)' }}
          >
            MARITIME INTELLIGENCE
          </span>
        )}
      </span>
    </span>
  )
}
