import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useIsMobile } from '../hooks/useIsMobile'
import { useLenis } from '../hooks/useLenis'
import { DemoModal } from '../components/DemoModal'
import { ErrorBoundary } from '../components/ErrorBoundary'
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
const AuthPage = lazy(() =>
  import('../auth/AuthPage').then((m) => ({ default: m.AuthPage })),
)
const PlanSelectionPage = lazy(() =>
  import('../onboarding/PlanSelectionPage').then((m) => ({ default: m.PlanSelectionPage })),
)
const OnboardingTourPage = lazy(() =>
  import('../onboarding/OnboardingTourPage').then((m) => ({ default: m.OnboardingTourPage })),
)
const PoseidonShell = lazy(() =>
  import('./layout/PoseidonShell').then((m) => ({ default: m.PoseidonShell })),
)
const GeneralWorkspacePage = lazy(() =>
  import('../domains/general/GeneralWorkspacePage').then((m) => ({
    default: m.GeneralWorkspacePage,
  })),
)
const CyberWorkspacePage = lazy(() =>
  import('../domains/cyber/CyberWorkspacePage').then((m) => ({
    default: m.CyberWorkspacePage,
  })),
)
const AirspaceLockedPage = lazy(() =>
  import('../domains/airspace/AirspaceLockedPage').then((m) => ({
    default: m.AirspaceLockedPage,
  })),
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

function WorkspaceFallback() {
  return (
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
            path="/login"
            element={
              <ErrorBoundary>
                <Suspense fallback={<WorkspaceFallback />}>
                  <AuthPage />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="/auth"
            element={
              <ErrorBoundary>
                <Suspense fallback={<WorkspaceFallback />}>
                  <AuthPage />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="/plans"
            element={
              <ErrorBoundary>
                <Suspense fallback={<WorkspaceFallback />}>
                  <PlanSelectionPage />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="/onboarding"
            element={
              <ErrorBoundary>
                <Suspense fallback={<WorkspaceFallback />}>
                  <OnboardingTourPage />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="/app"
            element={
              <ErrorBoundary>
                <Suspense fallback={<WorkspaceFallback />}>
                  <WorkspacePage />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="/workspace"
            element={
              <ErrorBoundary>
                <Suspense fallback={<WorkspaceFallback />}>
                  <PoseidonShell domain="general">
                    <GeneralWorkspacePage />
                  </PoseidonShell>
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="/marine"
            element={
              <ErrorBoundary>
                <Suspense fallback={<WorkspaceFallback />}>
                  <PoseidonShell domain="marine">
                    <WorkspacePage embedded />
                  </PoseidonShell>
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="/cyber"
            element={
              <ErrorBoundary>
                <Suspense fallback={<WorkspaceFallback />}>
                  <PoseidonShell domain="cyber">
                    <CyberWorkspacePage />
                  </PoseidonShell>
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="/airspace"
            element={
              <ErrorBoundary>
                <Suspense fallback={<WorkspaceFallback />}>
                  <PoseidonShell domain="airspace">
                    <AirspaceLockedPage />
                  </PoseidonShell>
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastViewport />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
