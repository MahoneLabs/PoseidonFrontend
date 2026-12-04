import { Icon } from '@iconify/react'
import { LogoLockup } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { scrollToAnchor } from '../hooks/useLenis'
import { useLandingStore } from '../state/useLandingStore'

const PRODUCT_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#detection', label: 'Detection rules' },
  { href: '#trust', label: 'Trust & citations' },
  { href: '#nigeria', label: 'Offline mode' },
]

const FOR_LINKS = [
  { href: '#nigeria', label: 'Fisheries officers' },
  { href: '#nigeria', label: 'NIMASA analysts' },
  { href: '#nigeria', label: 'Command centres' },
  { href: '#nigeria', label: 'Researchers' },
]

export function Footer() {
  const setDemoModalOpen = useLandingStore((s) => s.setDemoModalOpen)

  const handleAnchor = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    scrollToAnchor(href)
  }

  return (
    <footer className="relative z-10 bg-[var(--navy-900)] pt-16 pb-10 text-[var(--blue-100)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand on left, 3 link columns on right */}
        <div className="flex flex-col justify-between gap-12 md:flex-row">
          <div className="max-w-xs">
            <a
              href="#hero"
              onClick={(e) => handleAnchor(e, '#hero')}
              aria-label="Poseidon home"
              className="inline-block rounded-lg"
            >
              <LogoLockup variant="dark" size={28} />
            </a>
            <p className="mt-4 text-[14px] leading-relaxed text-[var(--blue-300)]/75">
              Maritime intelligence for Nigeria&apos;s ocean waters and agencies.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-16"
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
                    href="#problem"
                    onClick={(e) => handleAnchor(e, '#problem')}
                    className="transition-colors hover:text-[var(--white)]"
                  >
                    Impact
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setDemoModalOpen(true)}
                    className="cursor-pointer transition-colors hover:text-[var(--white)]"
                  >
                    Watch demo
                  </button>
                </li>
                <li>
                  <a
                    href="#cta"
                    onClick={(e) => handleAnchor(e, '#cta')}
                    className="transition-colors hover:text-[var(--white)]"
                  >
                    Request pilot access
                  </a>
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
        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-[var(--white)]/12 pt-6 text-[12px] text-[var(--blue-300)]/65 md:flex-row md:items-center">
          <p>
            &copy; 2026 Poseidon. Data from Global Fishing Watch (CC BY-NC 4.0); EEZ from Marine Regions (CC BY 4.0); coastline from Natural Earth.
          </p>
          <p className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Icon icon={ICONS.mapPin} width={14} height={14} aria-hidden="true" />
            <span>Built in Nigeria, for Africa &middot; All times UTC</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
