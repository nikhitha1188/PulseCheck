import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { ApiErrorResponse } from '../types/api'

export const TOKEN_STORAGE_KEY = 'pulsecheck_token'
export const USER_STORAGE_KEY = 'pulsecheck_user'
export const UNAUTHORIZED_EVENT = 'pulsecheck:unauthorized'

export class ApiError extends Error {
  status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const apiClient = axios.create({
  baseURL: 'http://localhost:5000/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  const isPublicRequest =
    config.url?.startsWith('/auth/') || config.url?.startsWith('/public/status/')
  if (token && !isPublicRequest) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      localStorage.removeItem(USER_STORAGE_KEY)
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }

    const message =
      error.response?.data?.error?.message ??
      error.message ??
      'Unable to reach the PulseCheck API.'
    return Promise.reject(new ApiError(message, error.response?.status))
  },
)
