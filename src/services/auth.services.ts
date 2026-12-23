import { authorizedRequest } from './axios'
import type {
  APISuccessResponse,
  AuthSessionItemDto,
  AuthUserDto,
  ChangePasswordPayload,
  EmailResendPayload,
  EmailVerifyPayload,
  ForgotPasswordPayload,
  GoogleLoginStartData,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
  TourCompletionPayload,
  WaitlistPayload,
  WaitlistResponseData,
} from './types'

const DEFAULT_PROD_API_URL = 'https://poseidon-api-2foq.onrender.com'
const RAW_BASE_URL =
  (import.meta.env['VITE_API_URL'] as string | undefined)?.trim() || DEFAULT_PROD_API_URL
const API_BASE = import.meta.env.DEV ? '' : RAW_BASE_URL.replace(/\/+$/, '')

export class AuthService {
  static register = '/api/v1/auth/register'
  static emailVerify = '/api/v1/auth/email/verify'
  static emailResend = '/api/v1/auth/email/resend'
  static login = '/api/v1/auth/login'
  static logout = '/api/v1/auth/logout'
  static me = '/api/v1/auth/me'
  static passwordForgot = '/api/v1/auth/password/forgot'
  static passwordReset = '/api/v1/auth/password/reset'
  static passwordChange = '/api/v1/auth/password/change'
  static sessions = '/api/v1/auth/sessions'
  static sessionById = (sessionId: string) =>
    `/api/v1/auth/sessions/${encodeURIComponent(sessionId)}`
  static googleLogin = '/api/v1/auth/google/login'
  static googleCallback = '/api/v1/auth/google/callback'
  static waitlist = '/api/plans/waitlist'
  static tour = '/api/onboarding/tour'

  async registerService(payload: RegisterPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<RegisterPayload, APISuccessResponse<AuthUserDto>>(
        'POST',
        AuthService.register,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in registerService:', error)
      throw error
    }
  }

  async emailVerifyService(payload: EmailVerifyPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<EmailVerifyPayload, APISuccessResponse<AuthUserDto>>(
        'POST',
        AuthService.emailVerify,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in emailVerifyService:', error)
      throw error
    }
  }

  async emailResendService(payload: EmailResendPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<EmailResendPayload, APISuccessResponse<unknown>>(
        'POST',
        AuthService.emailResend,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in emailResendService:', error)
      throw error
    }
  }

  async loginService(payload: LoginPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<LoginPayload, APISuccessResponse<AuthUserDto>>(
        'POST',
        AuthService.login,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in loginService:', error)
      throw error
    }
  }

  async logoutService(signal?: AbortSignal) {
    try {
      return await authorizedRequest<undefined, APISuccessResponse<unknown>>(
        'POST',
        AuthService.logout,
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in logoutService:', error)
      throw error
    }
  }

  async getMeService(signal?: AbortSignal) {
    try {
      return await authorizedRequest<undefined, APISuccessResponse<AuthUserDto>>(
        'GET',
        AuthService.me,
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in getMeService:', error)
      throw error
    }
  }

  async forgotPasswordService(payload: ForgotPasswordPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<ForgotPasswordPayload, APISuccessResponse<unknown>>(
        'POST',
        AuthService.passwordForgot,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in forgotPasswordService:', error)
      throw error
    }
  }

  async resetPasswordService(payload: ResetPasswordPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<ResetPasswordPayload, APISuccessResponse<unknown>>(
        'POST',
        AuthService.passwordReset,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in resetPasswordService:', error)
      throw error
    }
  }

  async changePasswordService(payload: ChangePasswordPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<ChangePasswordPayload, APISuccessResponse<unknown>>(
        'POST',
        AuthService.passwordChange,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in changePasswordService:', error)
      throw error
    }
  }

  async getSessionsService(signal?: AbortSignal) {
    try {
      return await authorizedRequest<undefined, APISuccessResponse<AuthSessionItemDto[]>>(
        'GET',
        AuthService.sessions,
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in getSessionsService:', error)
      throw error
    }
  }

  async revokeAllSessionsService(signal?: AbortSignal) {
    try {
      return await authorizedRequest<undefined, APISuccessResponse<unknown>>(
        'DELETE',
        AuthService.sessions,
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in revokeAllSessionsService:', error)
      throw error
    }
  }

  async revokeSessionByIdService(sessionId: string, signal?: AbortSignal) {
    try {
      return await authorizedRequest<undefined, APISuccessResponse<unknown>>(
        'DELETE',
        AuthService.sessionById(sessionId),
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in revokeSessionByIdService:', error)
      throw error
    }
  }

  async googleLoginService(returnTo?: string, signal?: AbortSignal) {
    try {
      const url = returnTo
        ? `${AuthService.googleLogin}?returnTo=${encodeURIComponent(returnTo)}`
        : AuthService.googleLogin
      return await authorizedRequest<undefined, APISuccessResponse<GoogleLoginStartData>>(
        'GET',
        url,
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in googleLoginService:', error)
      throw error
    }
  }

  getGoogleLoginUrl(returnTo?: string) {
    const base = `${API_BASE}${AuthService.googleLogin}`
    return returnTo ? `${base}?returnTo=${encodeURIComponent(returnTo)}` : base
  }

  async googleCallbackService(queryString: string, signal?: AbortSignal) {
    try {
      const url = queryString
        ? `${AuthService.googleCallback}${queryString.startsWith('?') ? queryString : `?${queryString}`}`
        : AuthService.googleCallback
      return await authorizedRequest<undefined, APISuccessResponse<AuthUserDto>>(
        'GET',
        url,
        undefined,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in googleCallbackService:', error)
      throw error
    }
  }

  async joinWaitlistService(payload: WaitlistPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<WaitlistPayload, APISuccessResponse<WaitlistResponseData>>(
        'POST',
        AuthService.waitlist,
        payload,
        signal,
      )
    } catch (error: unknown) {
      console.error('Error in joinWaitlistService:', error)
      throw error
    }
  }

  async saveTourCompletionService(payload: TourCompletionPayload, signal?: AbortSignal) {
    try {
      return await authorizedRequest<
        TourCompletionPayload,
        APISuccessResponse<{ tourCompleted: boolean }>
      >('POST', AuthService.tour, payload, signal)
    } catch (error: unknown) {
      console.error('Error in saveTourCompletionService:', error)
      throw error
    }
  }
}
