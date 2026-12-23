import { useQuery } from '@tanstack/react-query'
import { authService } from '../index'

export const AUTH_QUERY_KEYS = {
  ME: 'authMe',
  SESSIONS: 'authSessions',
} as const

// ── Get Current Authenticated User (GET /api/v1/auth/me) ──────────────────────
export const useAuthMeQuery = (enabled: boolean = true) => {
  const {
    data: authMeData,
    isLoading: authMeIsLoading,
    isFetching: authMeIsFetching,
    isError: authMeIsError,
    refetch: refetchAuthMe,
  } = useQuery({
    queryKey: [AUTH_QUERY_KEYS.ME],
    queryFn: async ({ signal }) => await authService.getMeService(signal),
    enabled,
    retry: false,
    staleTime: 1000 * 60 * 5,
  })

  return {
    authMeData,
    authMeIsLoading,
    authMeIsFetching,
    authMeIsError,
    refetchAuthMe,
  }
}

// ── List Active Sessions (GET /api/v1/auth/sessions) ──────────────────────────
export const useAuthSessionsQuery = (enabled: boolean = false) => {
  const {
    data: authSessionsData,
    isLoading: authSessionsIsLoading,
    isFetching: authSessionsIsFetching,
    isError: authSessionsIsError,
    refetch: refetchAuthSessions,
  } = useQuery({
    queryKey: [AUTH_QUERY_KEYS.SESSIONS],
    queryFn: async ({ signal }) => await authService.getSessionsService(signal),
    enabled,
    retry: false,
  })

  return {
    authSessionsData,
    authSessionsIsLoading,
    authSessionsIsFetching,
    authSessionsIsError,
    refetchAuthSessions,
  }
}
