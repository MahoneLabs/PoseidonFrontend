import { useMutation, useQueryClient } from '@tanstack/react-query'
import { authService } from '../index'
import { AUTH_QUERY_KEYS } from '../queries/auth'
import type {
  ChangePasswordPayload,
  EmailResendPayload,
  EmailVerifyPayload,
  ForgotPasswordPayload,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
  TourCompletionPayload,
  WaitlistPayload,
} from '../types'
import { getApiErrorMessage } from '../utils'
import { showPoseidonToast } from '../../utils/toast'

// ── Register (POST /api/v1/auth/register) ─────────────────────────────────────
export const useRegisterMutation = () => {
  const {
    isPending: registerIsPending,
    mutate: registerMutation,
    mutateAsync: registerMutationAsync,
    data: registerData,
    error: registerError,
    reset: resetRegister,
  } = useMutation({
    mutationFn: async (payload: RegisterPayload) => await authService.registerService(payload),
    onSuccess: (res) => {
      showPoseidonToast(
        'success',
        res?.message || 'Account created. Check your email for your verification token.',
      )
    },
    onError: (error: unknown) => {
      showPoseidonToast('error', getApiErrorMessage(error, 'Registration failed. Please retry.'))
    },
  })

  return {
    registerIsPending,
    registerMutation,
    registerMutationAsync,
    registerData,
    registerError,
    resetRegister,
  }
}

// ── Verify Email (POST /api/v1/auth/email/verify) ─────────────────────────────
export const useEmailVerifyMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: emailVerifyIsPending,
    mutate: emailVerifyMutation,
    mutateAsync: emailVerifyMutationAsync,
    data: emailVerifyData,
    error: emailVerifyError,
    reset: resetEmailVerify,
  } = useMutation({
    mutationFn: async (payload: EmailVerifyPayload) =>
      await authService.emailVerifyService(payload),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: [AUTH_QUERY_KEYS.ME] })
      showPoseidonToast('success', res?.message || 'Email verified successfully.')
    },
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Email verification failed. Please check your token and retry.'),
      )
    },
  })

  return {
    emailVerifyIsPending,
    emailVerifyMutation,
    emailVerifyMutationAsync,
    emailVerifyData,
    emailVerifyError,
    resetEmailVerify,
  }
}

// ── Resend Verification Email (POST /api/v1/auth/email/resend) ────────────────
export const useEmailResendMutation = () => {
  const {
    isPending: emailResendIsPending,
    mutate: emailResendMutation,
    mutateAsync: emailResendMutationAsync,
    data: emailResendData,
    error: emailResendError,
    reset: resetEmailResend,
  } = useMutation({
    mutationFn: async (payload: EmailResendPayload) =>
      await authService.emailResendService(payload),
    onSuccess: (res) => {
      showPoseidonToast('success', res?.message || 'Verification email resent.')
    },
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Could not resend verification email. Please retry.'),
      )
    },
  })

  return {
    emailResendIsPending,
    emailResendMutation,
    emailResendMutationAsync,
    emailResendData,
    emailResendError,
    resetEmailResend,
  }
}

// ── Login (POST /api/v1/auth/login) ───────────────────────────────────────────
export const useLoginMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: loginIsPending,
    mutate: loginMutation,
    mutateAsync: loginMutationAsync,
    data: loginData,
    error: loginError,
    reset: resetLogin,
  } = useMutation({
    mutationFn: async (payload: LoginPayload) => await authService.loginService(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [AUTH_QUERY_KEYS.ME] })
    },
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Sign-in failed. Please check your credentials and retry.'),
      )
    },
  })

  return {
    loginIsPending,
    loginMutation,
    loginMutationAsync,
    loginData,
    loginError,
    resetLogin,
  }
}

// ── Logout (POST /api/v1/auth/logout) ─────────────────────────────────────────
export const useLogoutMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: logoutIsPending,
    mutate: logoutMutation,
    mutateAsync: logoutMutationAsync,
    reset: resetLogout,
  } = useMutation({
    mutationFn: async () => await authService.logoutService(),
    onSettled: () => {
      queryClient.removeQueries({ queryKey: [AUTH_QUERY_KEYS.ME] })
      queryClient.removeQueries({ queryKey: [AUTH_QUERY_KEYS.SESSIONS] })
    },
  })

  return {
    logoutIsPending,
    logoutMutation,
    logoutMutationAsync,
    resetLogout,
  }
}

// ── Forgot Password (POST /api/v1/auth/password/forgot) ───────────────────────
export const useForgotPasswordMutation = () => {
  const {
    isPending: forgotPasswordIsPending,
    mutate: forgotPasswordMutation,
    mutateAsync: forgotPasswordMutationAsync,
    data: forgotPasswordData,
    error: forgotPasswordError,
    reset: resetForgotPassword,
  } = useMutation({
    mutationFn: async (payload: ForgotPasswordPayload) =>
      await authService.forgotPasswordService(payload),
    onSuccess: (res) => {
      showPoseidonToast(
        'success',
        res?.message || 'Password reset instructions sent if the account exists.',
      )
    },
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Could not start password reset. Please retry.'),
      )
    },
  })

  return {
    forgotPasswordIsPending,
    forgotPasswordMutation,
    forgotPasswordMutationAsync,
    forgotPasswordData,
    forgotPasswordError,
    resetForgotPassword,
  }
}

// ── Reset Password (POST /api/v1/auth/password/reset) ─────────────────────────
export const useResetPasswordMutation = () => {
  const {
    isPending: resetPasswordIsPending,
    mutate: resetPasswordMutation,
    mutateAsync: resetPasswordMutationAsync,
    data: resetPasswordData,
    error: resetPasswordError,
    reset: resetResetPassword,
  } = useMutation({
    mutationFn: async (payload: ResetPasswordPayload) =>
      await authService.resetPasswordService(payload),
    onSuccess: (res) => {
      showPoseidonToast('success', res?.message || 'Password reset successfully. You can sign in now.')
    },
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Password reset failed. Please check your token and retry.'),
      )
    },
  })

  return {
    resetPasswordIsPending,
    resetPasswordMutation,
    resetPasswordMutationAsync,
    resetPasswordData,
    resetPasswordError,
    resetResetPassword,
  }
}

// ── Change Password (POST /api/v1/auth/password/change) ───────────────────────
export const useChangePasswordMutation = () => {
  const {
    isPending: changePasswordIsPending,
    mutate: changePasswordMutation,
    mutateAsync: changePasswordMutationAsync,
    error: changePasswordError,
    reset: resetChangePassword,
  } = useMutation({
    mutationFn: async (payload: ChangePasswordPayload) =>
      await authService.changePasswordService(payload),
    onSuccess: (res) => {
      showPoseidonToast('success', res?.message || 'Password updated successfully.')
    },
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Could not update password. Please verify your current password.'),
      )
    },
  })

  return {
    changePasswordIsPending,
    changePasswordMutation,
    changePasswordMutationAsync,
    changePasswordError,
    resetChangePassword,
  }
}

// ── Revoke All Sessions (DELETE /api/v1/auth/sessions) ────────────────────────
export const useRevokeAllSessionsMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: revokeAllSessionsIsPending,
    mutate: revokeAllSessionsMutation,
    mutateAsync: revokeAllSessionsMutationAsync,
  } = useMutation({
    mutationFn: async () => await authService.revokeAllSessionsService(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [AUTH_QUERY_KEYS.SESSIONS] })
      showPoseidonToast('info', 'All active sessions revoked.')
    },
    onError: (error: unknown) => {
      showPoseidonToast('error', getApiErrorMessage(error, 'Could not revoke sessions.'))
    },
  })

  return {
    revokeAllSessionsIsPending,
    revokeAllSessionsMutation,
    revokeAllSessionsMutationAsync,
  }
}

// ── Revoke Single Session (DELETE /api/v1/auth/sessions/{session_id}) ─────────
export const useRevokeSessionMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: revokeSessionIsPending,
    mutate: revokeSessionMutation,
    mutateAsync: revokeSessionMutationAsync,
  } = useMutation({
    mutationFn: async (sessionId: string) => await authService.revokeSessionByIdService(sessionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [AUTH_QUERY_KEYS.SESSIONS] })
      showPoseidonToast('info', 'Session revoked.')
    },
    onError: (error: unknown) => {
      showPoseidonToast('error', getApiErrorMessage(error, 'Could not revoke session.'))
    },
  })

  return {
    revokeSessionIsPending,
    revokeSessionMutation,
    revokeSessionMutationAsync,
  }
}

// ── Google OAuth Callback (GET /api/v1/auth/google/callback) ──────────────────
export const useGoogleCallbackMutation = () => {
  const queryClient = useQueryClient()
  const {
    isPending: googleCallbackIsPending,
    mutate: googleCallbackMutation,
    mutateAsync: googleCallbackMutationAsync,
    error: googleCallbackError,
  } = useMutation({
    mutationFn: async (queryString: string) =>
      await authService.googleCallbackService(queryString),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [AUTH_QUERY_KEYS.ME] })
    },
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Google sign-in could not be completed.'),
      )
    },
  })

  return {
    googleCallbackIsPending,
    googleCallbackMutation,
    googleCallbackMutationAsync,
    googleCallbackError,
  }
}

// ── Join Waitlist (POST /api/plans/waitlist) ──────────────────────────────────
export const useJoinWaitlistMutation = () => {
  const {
    isPending: joinWaitlistIsPending,
    mutate: joinWaitlistMutation,
    mutateAsync: joinWaitlistMutationAsync,
  } = useMutation({
    mutationFn: async (payload: WaitlistPayload) => await authService.joinWaitlistService(payload),
    onError: (error: unknown) => {
      showPoseidonToast(
        'error',
        getApiErrorMessage(error, 'Could not save waitlist request. Please retry.'),
      )
    },
  })

  return {
    joinWaitlistIsPending,
    joinWaitlistMutation,
    joinWaitlistMutationAsync,
  }
}

// ── Save Tour Completion (POST /api/onboarding/tour) ──────────────────────────
export const useSaveTourCompletionMutation = () => {
  const {
    isPending: saveTourIsPending,
    mutate: saveTourMutation,
    mutateAsync: saveTourMutationAsync,
  } = useMutation({
    mutationFn: async (payload: TourCompletionPayload) =>
      await authService.saveTourCompletionService(payload),
  })

  return {
    saveTourIsPending,
    saveTourMutation,
    saveTourMutationAsync,
  }
}
