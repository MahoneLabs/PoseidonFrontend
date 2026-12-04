import { useReducedMotion } from '../hooks/useReducedMotion'
import { useIsMobile } from '../hooks/useIsMobile'
import { useLenis } from '../hooks/useLenis'
import { DemoModal } from '../components/DemoModal'
import { Nav } from '../sections/Nav'
import { Hero } from '../sections/Hero'
import { Problem } from '../sections/Problem'
import { WhyPoseidon } from '../sections/WhyPoseidon'
import { HowItWorks } from '../sections/HowItWorks'
import { WorkflowJourney } from '../sections/WorkflowJourney'
import { Detection } from '../sections/Detection'
import { Trust } from '../sections/Trust'
import { Audience } from '../sections/Audience'
import { BuiltForNigeria } from '../sections/BuiltForNigeria'
import { Faq } from '../sections/Faq'
import { Cta } from '../sections/Cta'
import { Footer } from '../sections/Footer'

export function App() {
  useReducedMotion()
  useIsMobile()
  useLenis()

  return (
    <div className="relative min-h-screen bg-[var(--blue-50)]">
      {/* Skip link for keyboard and screen-reader users */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Nav />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        <Hero />
        <Problem />
        <WhyPoseidon />
        <HowItWorks />
        <WorkflowJourney />
        <Detection />
        <Trust />
        <Audience />
        <BuiltForNigeria />
        <Faq />
        <Cta />
      </main>

      <Footer />

      <DemoModal />
    </div>
  )
}
