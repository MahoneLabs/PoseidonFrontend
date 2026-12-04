import symbolBlue from './poseidon-brand-assets/01-poseidon-symbol-blue.svg'
import symbolWhite from './poseidon-brand-assets/02-poseidon-symbol-white.svg'
import symbolNavy from './poseidon-brand-assets/03-poseidon-symbol-navy.svg'
import logoHorizontal from './poseidon-brand-assets/04-poseidon-logo-horizontal.svg'
import logoHorizontalWhite from './poseidon-brand-assets/05-poseidon-logo-horizontal-white.svg'
import appIcon from './poseidon-brand-assets/07-poseidon-app-icon.svg'

interface LogoMarkProps {
  size?: number
  variant?: 'app-icon' | 'blue' | 'white' | 'navy'
  className?: string
}

const MARK_SOURCES = {
  'app-icon': appIcon,
  blue: symbolBlue,
  white: symbolWhite,
  navy: symbolNavy,
} as const

/**
 * Renders the official Poseidon brand mark / app icon from `src/assets/poseidon-brand-assets/`.
 */
export function LogoMark({
  size = 32,
  variant = 'app-icon',
  className = '',
}: LogoMarkProps) {
  return (
    <img
      src={MARK_SOURCES[variant]}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 object-contain select-none ${className}`}
    />
  )
}

interface LogoLockupProps {
  variant?: 'dark' | 'light'
  size?: number
  className?: string
}

/**
 * Renders the official horizontal Poseidon wordmark lockup:
 * - `dark`: white symbol + white wordmark (`05-poseidon-logo-horizontal-white.svg`) for Deep Navy backgrounds
 * - `light`: blue symbol + navy wordmark (`04-poseidon-logo-horizontal.svg`) for light/white backgrounds
 */
export function LogoLockup({
  variant = 'dark',
  size = 28,
  className = '',
}: LogoLockupProps) {
  const src = variant === 'dark' ? logoHorizontalWhite : logoHorizontal
  return (
    <img
      src={src}
      alt="POSEIDON"
      style={{ height: size, width: 'auto' }}
      className={`block shrink-0 select-none ${className}`}
    />
  )
}
