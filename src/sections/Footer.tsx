import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { LogoLockup } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { scrollToAnchor } from '../hooks/useLenis'
import { useLandingStore } from '../state/useLandingStore'

const PRODUCT_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#detection', label: 'Detection rules' },
  { href: '#trust', label: 'Trust & citations' },
  { href: '#nigeria', label: 'Nigerian coverage' },
]

const FOR_LINKS = [
  { href: '#audience', label: 'Fisheries officers' },
  { href: '#audience', label: 'NIMASA analysts' },
  { href: '#audience', label: 'Command centres' },
  { href: '#audience', label: 'Researchers' },
]

export function Footer() {
  const setDemoModalOpen = useLandingStore((s) => s.setDemoModalOpen)

  const handleAnchor = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    scrollToAnchor(href)
  }

  return (
    <footer className="relative z-10 bg-[var(--navy-900)] pt-12 pb-8 text-[var(--blue-100)] sm:pt-16 sm:pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand on left, 3 link columns on right */}
        <div className="flex flex-col justify-between gap-10 md:flex-row md:gap-12">
          <div className="max-w-xs">
            <a
              href="#hero"
              onClick={(e) => handleAnchor(e, '#hero')}
              aria-label="Poseidon home"
              className="inline-block rounded-lg"
            >
              <LogoLockup variant="dark" size={28} />
            </a>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[var(--blue-300)]/75 sm:mt-4 sm:text-[14px]">
              Maritime intelligence for Nigeria&apos;s ocean waters and agencies.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3 sm:gap-12 lg:gap-16"
          >
            {/* Column 1: Product */}
            <div>
              <h2 className="text-[14px] font-bold text-[var(--white)]">Product</h2>
              <ul className="mt-4 space-y-2.5 text-[14px] text-[var(--blue-300)]/75">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      onClick={(e) => handleAnchor(e, link.href)}
                      className="transition-colors hover:text-[var(--white)]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 2: For */}
            <div>
              <h2 className="text-[14px] font-bold text-[var(--white)]">For</h2>
              <ul className="mt-4 space-y-2.5 text-[14px] text-[var(--blue-300)]/75">
                {FOR_LINKS.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      onClick={(e) => handleAnchor(e, link.href)}
                      className="transition-colors hover:text-[var(--white)]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Platform */}
            <div>
              <h2 className="text-[14px] font-bold text-[var(--white)]">Platform</h2>
              <ul className="mt-4 space-y-2.5 text-[14px] text-[var(--blue-300)]/75">
                <li>
                  <a
                    href="#faq"
                    onClick={(e) => handleAnchor(e, '#faq')}
                    className="transition-colors hover:text-[var(--white)]"
                  >
                    FAQ
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setDemoModalOpen(true)}
                    className="cursor-pointer transition-colors hover:text-[var(--white)]"
                  >
                    Request a demo
                  </button>
                </li>
                <li>
                  <Link
                    to="/login"
                    className="transition-colors hover:text-[var(--white)]"
                  >
                    Get started
                  </Link>
                </li>
                <li>
                  <a
                    href="#trust"
                    onClick={(e) => handleAnchor(e, '#trust')}
                    className="transition-colors hover:text-[var(--white)]"
                  >
                    Data sources
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        {/* Bottom Divider + Legal / Location Row */}
        <div className="mt-10 flex flex-col justify-between gap-2.5 border-t border-[var(--white)]/12 pt-5 text-[12px] text-[var(--blue-300)]/65 sm:mt-14 sm:gap-3 sm:pt-6 md:flex-row md:items-center">
          <p>
            &copy; 2026 Poseidon. 
          </p>
          <p className="inline-flex flex-wrap items-center gap-1.5">
            <Icon icon={ICONS.mapPin} width={14} height={14} aria-hidden="true" />
            <span>Built in Nigeria, for Africa &middot; All times UTC</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
