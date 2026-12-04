import { useReducedMotion } from '../hooks/useReducedMotion'
import { useIsMobile } from '../hooks/useIsMobile'
import { useLenis } from '../hooks/useLenis'
import { useScrollProgress } from '../hooks/useScrollProgress'
import { DemoModal } from '../components/DemoModal'
import { Nav } from '../sections/Nav'
import { Hero } from '../sections/Hero'
import { Problem } from '../sections/Problem'
import { HowItWorks } from '../sections/HowItWorks'
import { Detection } from '../sections/Detection'
import { Trust } from '../sections/Trust'
import { BuiltForNigeria } from '../sections/BuiltForNigeria'
import { Cta } from '../sections/Cta'
import { Footer } from '../sections/Footer'

export function App() {
  useReducedMotion()
  useIsMobile()
  useLenis()
  const progressBarRef = useScrollProgress()

  return (
    <div className="relative min-h-screen bg-[var(--blue-50)]">
      {/* Skip link for keyboard and screen-reader users */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Thin top scroll-progress bar in blue-500 */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-[var(--blue-500)] will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      <Nav />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        <Hero />
        <Problem />
        <HowItWorks />
        <Detection />
        <Trust />
        <BuiltForNigeria />
        <Cta />
      </main>

      <Footer />

      <DemoModal />
    </div>
  )
}
