import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useIsMobile } from '../hooks/useIsMobile'
import { useLenis } from '../hooks/useLenis'
import { DemoModal } from '../components/DemoModal'
import { ToastViewport } from '../components/ToastViewport'
import { LogoMark } from '../assets/Logo'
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

const WorkspacePage = lazy(() =>
  import('../workspace/WorkspacePage').then((m) => ({ default: m.WorkspacePage })),
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

function LandingPage() {
  useLenis()

  return (
    <div className="relative min-h-screen bg-[var(--blue-50)]">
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

export function App() {
  useReducedMotion()
  useIsMobile()

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/app"
            element={
              <Suspense
                fallback={
                  <div
                    role="status"
                    aria-label="Loading Poseidon workspace"
                    className="flex h-dvh items-center justify-center bg-[var(--blue-50)]"
                  >
                    <div className="relative flex h-24 w-24 items-center justify-center">
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-[var(--blue-500)]/15 motion-safe:animate-ping"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-2 rounded-full border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-card)]"
                      />
                      <div className="relative motion-safe:animate-pulse">
                        <LogoMark size={42} variant="blue" />
                      </div>
                    </div>
                    <span className="sr-only">Loading Poseidon workspace</span>
                  </div>
                }
              >
                <WorkspacePage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastViewport />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
