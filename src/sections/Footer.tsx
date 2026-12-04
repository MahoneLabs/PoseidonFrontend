import { LogoLockup } from '../assets/Logo'
import { scrollToAnchor } from '../hooks/useLenis'

const FOOTER_LINKS = [
  { href: '#problem', label: 'Impact' },
  { href: '#how-it-works', label: 'Product' },
  { href: '#detection', label: 'Detection' },
  { href: '#trust', label: 'Trust' },
  { href: '#nigeria', label: 'Nigeria' },
]

const TEAM_NAMES = [
  'Akintunde Tawose David',
  'Adebayo Peter Oluwagbemileke',
  'David Akintunde',
  'Praise Odeyemi',
]

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-[var(--blue-300)]/20 bg-[var(--navy-900)] py-14 text-[var(--blue-100)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 border-b border-[var(--blue-300)]/20 pb-8 md:flex-row md:items-center">
          <div>
            <LogoLockup variant="dark" showTagline size={32} />
            <p className="mt-3 text-[13px] text-[var(--blue-300)]">
              Prototype for the NIMASA BEAP National Innovation Hackathon, Track 09
            </p>
          </div>

          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault()
                      scrollToAnchor(link.href)
                    }}
                    className="text-[13px] font-semibold text-[var(--blue-100)] transition-colors hover:text-[var(--white)]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-6 space-y-3 text-[12px] leading-relaxed text-[var(--blue-300)]/90">
          <p>
            Data from Global Fishing Watch (CC BY-NC 4.0); EEZ from Marine Regions (CC BY 4.0); coastline from Natural Earth.
          </p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-mono font-semibold text-[var(--white)]">All times UTC</span>
            <span>EEZ boundary is indicative, not a legal boundary.</span>
          </p>
          <p className="pt-2 text-[var(--blue-100)]">
            <span className="font-semibold text-[var(--blue-300)]">Team: </span>
            {TEAM_NAMES.join(' • ')}
          </p>
        </div>
      </div>
    </footer>
  )
}
