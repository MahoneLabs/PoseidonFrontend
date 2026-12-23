import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Icon } from '@iconify/react'
import { ICONS } from '../lib/icons'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  title?: string
  description?: string
}

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string | null
}

/**
 * Catches render/lifecycle errors in child trees (including lazy-loaded Suspense chunks).
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('Poseidon ErrorBoundary caught error:', error, info)
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: null })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div
          role="alert"
          className="flex min-h-[240px] w-full flex-col items-center justify-center rounded-[16px] border border-[var(--blue-200)] bg-[var(--white)] p-6 text-center shadow-[var(--shadow-card)]"
        >
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--danger)]/10 text-[var(--danger)]">
            <Icon icon={ICONS.info} width={22} height={22} aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-[16px] font-bold text-[var(--navy-900)]">
            {this.props.title ?? 'Unable to load this view'}
          </h2>
          <p className="mt-1 max-w-md text-[13px] text-[var(--ink-600)]">
            {this.props.description ??
              this.state.errorMessage ??
              'Something went wrong while rendering this section.'}
          </p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--blue-600)] px-4 py-2 text-[13px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--navy-700)]"
          >
            Try again
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
