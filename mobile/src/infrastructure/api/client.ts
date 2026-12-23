import { Platform } from 'react-native'
import axios, { create, isAxiosError, type InternalAxiosRequestConfig } from 'axios'
import { API_V1_URL } from '@/infrastructure/config/env'
import { authResponseSchema } from './dto/auth'
import { toAuthTokens, toAuthenticatedUser } from './mappers/authMapper'
import { normalizeApiError } from './errors'
import { authSessionStorage } from '@/infrastructure/storage/authSessionStorage'

interface RetryableAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

type UnauthorizedHandler = () => void

type RefreshOutcome = 'refreshed' | 'invalid' | 'transient'

let unauthorizedHandler: UnauthorizedHandler | null = null
let refreshPromise: Promise<RefreshOutcome> | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

function notifyUnauthorized(): void {
  const handler = unauthorizedHandler
  if (handler) handler()
}

export const apiClient = create({
  baseURL: API_V1_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

// Dev-only, sanitized Reactotron request/response logging. Registered before the auth/error
// interceptors so raw responses and AxiosErrors are logged before normalization or token refresh.
if (__DEV__ && process.env.NODE_ENV !== 'test' && Platform.OS !== 'web') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { attachApiLogging } = require('@/platform/reactotron') as typeof import('@/platform/reactotron')
  attachApiLogging(apiClient)
  // The refresh-token call uses the default axios instance directly.
  attachApiLogging(axios)
}

apiClient.interceptors.request.use(async (config) => {
  const session = await authSessionStorage.load()
  if (session) {
    config.headers = config.headers ?? {}
    config.headers.set('Authorization', `Bearer ${session.tokens.accessToken}`)
  }
  return config
})

function isAuthEndpoint(url: string | undefined): boolean {
  if (!url) return false
  const path = url.split('?')[0] ?? ''
  return ['/auth/login', '/auth/register', '/auth/refresh'].some((suffix) => path.endsWith(suffix))
}

async function refreshAccessToken(): Promise<RefreshOutcome> {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async (): Promise<RefreshOutcome> => {
    const session = await authSessionStorage.load()
    if (!session?.tokens.refreshToken) return 'invalid'
    try {
      // Raw axios: avoid the request/response interceptors (no loop, no stale Authorization header).
      const response = await axios.post(
        `${API_V1_URL}/auth/refresh`,
        { refreshToken: session.tokens.refreshToken },
        { timeout: 15_000, headers: { 'Content-Type': 'application/json' } },
      )
      const parsed = authResponseSchema.safeParse((response.data as { data?: unknown } | undefined)?.data)
      if (!parsed.success) return 'invalid'
      const user = toAuthenticatedUser(parsed.data.user)
      const tokens = toAuthTokens(parsed.data)
      await authSessionStorage.updateTokens(tokens, user)
      return 'refreshed'
    } catch (error) {
      // Keep the cached session on network/timeout failures so offline-first still works.
      if (isAxiosError(error) && !error.response) return 'transient'
      await authSessionStorage.clear()
      return 'invalid'
    }
  })().finally(() => {
    refreshPromise = null
  })

  return refreshPromise
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (isAxiosError(error)) {
      const original = error.config as RetryableAxiosRequestConfig | undefined
      const status = error.response?.status
      if (status === 401 && original && !isAuthEndpoint(original.url)) {
        if (!original._retry) {
          original._retry = true
          const outcome = await refreshAccessToken()
          if (outcome === 'refreshed') {
            const session = await authSessionStorage.load()
            if (session) {
              original.headers = original.headers ?? {}
              original.headers.set('Authorization', `Bearer ${session.tokens.accessToken}`)
              return apiClient.request(original)
            }
          }
          if (outcome === 'transient') {
            return Promise.reject(normalizeApiError(error))
          }
        }
        notifyUnauthorized()
      }
    }
    return Promise.reject(normalizeApiError(error))
  },
)
