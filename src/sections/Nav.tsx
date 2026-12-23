import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { LogoLockup } from '../assets/Logo'
import { MagneticButton } from '../components/MagneticButton'
import { ICONS } from '../lib/icons'
import { scrollToAnchor } from '../hooks/useLenis'
import { useLandingStore } from '../state/useLandingStore'

const NAV_LINKS = [
  { href: '#how-it-works', label: 'Product' },
  { href: '#detection', label: 'Detection' },
  { href: '#journey', label: 'How it works' },
  { href: '#nigeria', label: 'Coverage' },
  { href: '#faq', label: 'FAQ' },
]

export function Nav() {
  const navigate = useNavigate()
  const isScrolledPastHero = useLandingStore((s) => s.isScrolledPastHero)
  const setDemoModalOpen = useLandingStore((s) => s.setDemoModalOpen)
  const [hidden, setHidden] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    let lastY = window.scrollY

    const onScroll = () => {
      const currentY = window.scrollY
      const delta = currentY - lastY
      if (currentY > 140 && delta > 10) {
        setHidden(true)
        setMobileMenuOpen(false)
      } else if (delta < -6 || currentY <= 80) {
        setHidden(false)
      }
      lastY = currentY
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    setMobileMenuOpen(false)
    scrollToAnchor(href)
  }

  return (
    <header
      className={`fixed inset-x-0 top-4 z-40 px-4 transition-transform duration-200 ${
        hidden ? '-translate-y-24' : 'translate-y-0'
      }`}
    >
      <div
        className={`mx-auto flex h-14 max-w-5xl items-center justify-between rounded-full border px-3 pl-4 transition-all duration-200 backdrop-blur-md ${
          isScrolledPastHero
            ? 'border-[var(--blue-200)] bg-[var(--white-glass)] shadow-[var(--shadow-float)]'
            : 'border-[var(--white)]/15 bg-[var(--navy-900-glass)] shadow-[var(--shadow-float)]'
        }`}
      >
        <a
          href="#hero"
          onClick={(e) => handleLinkClick(e, '#hero')}
          aria-label="Poseidon home"
          className="rounded-full pr-2 focus-visible:outline-2"
        >
          <LogoLockup variant={isScrolledPastHero ? 'light' : 'dark'} size={28} />
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link, idx) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  className={`rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors duration-150 ${
                    idx === 0 && !isScrolledPastHero
                      ? 'bg-[var(--white)]/12 text-[var(--white)]'
                      : isScrolledPastHero
                        ? 'text-[var(--ink-600)] hover:bg-[var(--blue-100)] hover:text-[var(--navy-700)]'
                        : 'text-[var(--blue-100)] hover:bg-[var(--white)]/10 hover:text-[var(--white)]'
                  }`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={() => setDemoModalOpen(true)}
            className={`cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${
              isScrolledPastHero
                ? 'text-[var(--navy-700)] hover:text-[var(--blue-600)]'
                : 'text-[var(--white)]/90 hover:text-[var(--white)]'
            }`}
          >
            Request a demo
          </button>

          <MagneticButton strength={0.16}>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--blue-600)] px-4 py-2 text-[13px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)]"
            >
              Get started
              <Icon icon={ICONS.arrowRight} width={14} height={14} aria-hidden="true" />
            </button>
          </MagneticButton>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="hidden cursor-pointer items-center gap-1.5 rounded-full bg-[var(--blue-600)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] sm:inline-flex"
          >
            Get started
            <Icon icon={ICONS.arrowRight} width={13} height={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`inline-flex items-center justify-center rounded-full p-2 ${
              isScrolledPastHero ? 'text-[var(--navy-700)]' : 'text-[var(--white)]'
            }`}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            <Icon
              icon={mobileMenuOpen ? ICONS.x : ICONS.menu}
              width={20}
              height={20}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Mobile & tablet menu dropdown */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="mx-auto mt-2 max-w-5xl rounded-[20px] border border-[var(--blue-200)] bg-[var(--white)] p-4 shadow-[var(--shadow-float)] lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  className="block rounded-xl px-3 py-2.5 text-[15px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-col gap-2 border-t border-[var(--blue-200)] pt-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false)
                setDemoModalOpen(true)
              }}
              className="w-full rounded-full border border-[var(--blue-200)] py-2.5 text-[14px] font-semibold text-[var(--navy-700)]"
            >
              Request a demo
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false)
                navigate('/login')
              }}
              className="w-full rounded-full bg-[var(--blue-600)] py-2.5 text-[14px] font-semibold text-[var(--white)]"
            >
              Get started
            </button>
          </div>
        </nav>
      )}
    </header>
  )
}
