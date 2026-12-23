import axios from 'axios'
import type { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios'
import type { APISuccessResponse } from './types'
import { showErrorToast } from '../utils/toast'

// Use Vite dev proxy in development (avoids CORS on localhost);
// in production, use VITE_API_URL from hosting env vars or fall back to the deployed Render API
const DEFAULT_PROD_API_URL = 'https://poseidon-api-2foq.onrender.com'
const RAW_BASE_URL =
  (import.meta.env['VITE_API_URL'] as string | undefined)?.trim() || DEFAULT_PROD_API_URL
const BASE_URL = import.meta.env.DEV ? '' : RAW_BASE_URL.replace(/\/+$/, '')

const defaultHeaders: Record<string, string> = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
}

const instance = axios.create({
  baseURL: BASE_URL,
  headers: defaultHeaders,
  timeout: 60000,
  withCredentials: false,
})

// Response interceptor
instance.interceptors.response.use(
  ({ data }: AxiosResponse<APISuccessResponse>): AxiosResponse<APISuccessResponse> => {
    return data as unknown as AxiosResponse<APISuccessResponse>
  },
  (error: AxiosError<Record<string, unknown>>) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error)
    }

    if (error.response?.status === 429) {
      showErrorToast('Too many requests. Please wait a moment and try again.')
    }

    // Check for network connectivity on Web
    if (!error.response) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const msg = 'Network error. Please check your internet connection.'
        showErrorToast(msg)
        const friendly = {
          response: { data: { message: msg }, status: null },
          message: msg,
        }
        return Promise.reject(friendly)
      }
      showErrorToast('Could not reach the Poseidon server.')
      return Promise.reject(error)
    }

    if (error.response) {
      return Promise.reject(error.response.data)
    }

    showErrorToast('An error was encountered.')
    return Promise.reject(null)
  },
)

// Helpers to detect FormData or raw binary Blob (e.g. voice recordings)
const isFormData = (data: unknown): data is FormData => {
  return Boolean(data && typeof (data as FormData).append === 'function')
}

const isBlob = (data: unknown): data is Blob => {
  return typeof Blob !== 'undefined' && data instanceof Blob
}

// Open-access request helper (Poseidon Marine open-access endpoints)
export const unauthorizedRequest = async <T, K>(
  method: 'POST' | 'GET' | 'PUT' | 'DELETE' | 'PATCH',
  url: string,
  data?: T,
  signal?: AbortSignal,
  withCredentials = false,
): Promise<K> => {
  const isForm = isFormData(data)
  const isRawBlob = isBlob(data)

  let headers: Record<string, string>
  if (isForm) {
    headers = { 'Content-Type': 'multipart/form-data', Accept: 'application/json' }
  } else if (isRawBlob) {
    const baseMime = (data.type || 'audio/webm').split(';')[0].trim() || 'audio/webm'
    headers = { 'Content-Type': baseMime, Accept: 'application/json' }
  } else {
    headers = { ...defaultHeaders }
  }

  const config: AxiosRequestConfig<T> = {
    method,
    url,
    data: method === 'GET' ? undefined : data,
    signal,
    headers,
    withCredentials,
  }

  const response = (await instance.request(config)) as K
  return response
}

// Credentialed request helper (sends HTTP-only session cookies for /api/v1/auth/*)
export const authorizedRequest = async <T, K>(
  method: 'POST' | 'GET' | 'PUT' | 'DELETE' | 'PATCH',
  url: string,
  data?: T,
  signal?: AbortSignal,
): Promise<K> => unauthorizedRequest<T, K>(method, url, data, signal, true)

export default instance
