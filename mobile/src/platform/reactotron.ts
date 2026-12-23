import AsyncStorage from '@react-native-async-storage/async-storage'
import { isAxiosError, type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import Reactotron from 'reactotron-react-native'
import { ApiError } from '@/infrastructure/api/errors'
import { redactSensitive } from './redact'

/**
 * Reactotron is a development-only debugging client. This module is loaded conditionally behind
 * `__DEV__` (see `src/app/_layout.tsx` and `src/infrastructure/api/client.ts`), so release, test,
 * and web bundles never include it. All network payloads pass through `redactSensitive` before
 * being sent to the desktop app.
 */

interface TrackedRequestConfig extends InternalAxiosRequestConfig {
  _reactotronStopTimer?: () => number
}

const reactotronHost = process.env.EXPO_PUBLIC_REACTOTRON_HOST?.trim()

export const reactotron = Reactotron.setAsyncStorageHandler(AsyncStorage)
  .configure({
    name: 'Shema Mobile',
    ...(reactotronHost ? { host: reactotronHost } : {}),
  })
  .useReactNative({
    asyncStorage: true,
    editor: false,
    errors: true,
    log: true,
    // The built-in networking plugin records raw requests (including Authorization headers and
    // login passwords). Use the sanitized axios logging below instead.
    networking: false,
    overlay: false,
    storybook: false,
  })
  .connect()

function toHeaderRecord(headers: unknown): Record<string, string> {
  if (!headers || typeof headers !== 'object') return {}
  const maybeHeaders = headers as { toJSON?: () => unknown }
  const source = typeof maybeHeaders.toJSON === 'function' ? maybeHeaders.toJSON() : headers
  if (!source || typeof source !== 'object') return {}

  const record: Record<string, string> = {}
  for (const [key, value] of Object.entries(source as Record<string, unknown>)) {
    if (value === undefined || value === null) continue
    record[key] = Array.isArray(value) ? value.map(String).join(', ') : String(value)
  }
  return redactSensitive(record)
}

function fullUrl(config: InternalAxiosRequestConfig): string {
  const url = config.url ?? ''
  const baseURL = config.baseURL ?? ''
  if (!baseURL || /^https?:\/\//i.test(url)) return url
  return `${baseURL.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}`
}

function redactBody(body: unknown): unknown {
  if (typeof body !== 'string') return redactSensitive(body ?? null)
  const trimmed = body.trim()
  const looksLikeJson =
    (trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))
  if (!looksLikeJson) return body
  try {
    return redactSensitive(JSON.parse(trimmed) as unknown)
  } catch {
    return body
  }
}

function elapsedMs(config: TrackedRequestConfig): number {
  const stopTimer = config._reactotronStopTimer
  return stopTimer ? Math.max(0, Math.round(stopTimer())) : 0
}

function emitApiResponse(
  config: TrackedRequestConfig,
  status: number,
  body: unknown,
  responseHeaders: unknown,
): void {
  const request = {
    url: fullUrl(config),
    method: (config.method ?? 'get').toUpperCase(),
    data: redactBody(config.data),
    headers: toHeaderRecord(config.headers),
    params: redactSensitive(config.params ?? null),
  }
  // reactotron-core's type declares `body` as string, but at runtime it accepts JSON values
  // (its own networking plugin sends parsed objects too).
  reactotron.apiResponse(
    request,
    {
      body: body as string,
      status,
      headers: toHeaderRecord(responseHeaders),
    },
    elapsedMs(config),
  )
}

function logSuccess(response: AxiosResponse): void {
  const config = response.config as TrackedRequestConfig
  emitApiResponse(config, response.status, redactBody(response.data), response.headers)
}

function logError(error: unknown): void {
  if (isAxiosError(error) && error.config) {
    const config = error.config as TrackedRequestConfig
    const response = error.response
    const body = response
      ? redactBody(response.data)
      : { error: { code: error.code ?? 'NETWORK_ERROR', message: error.message } }
    emitApiResponse(config, response?.status ?? 0, body, response?.headers)
    return
  }

  if (error instanceof ApiError) {
    reactotron.display({
      name: 'API ERROR',
      preview: `${error.code}${error.status ? ` (${error.status})` : ''}: ${error.message}`,
      value: redactSensitive({
        code: error.code,
        status: error.status ?? 0,
        details: error.details ?? null,
      }),
    })
  }
}

const attachedInstances = new WeakSet<AxiosInstance>()

/**
 * Hooks an axios instance into Reactotron's network timeline with credential redaction.
 * Safe to call more than once per instance; logging failures never affect the request itself.
 */
export function attachApiLogging(instance: AxiosInstance): void {
  if (attachedInstances.has(instance)) return
  attachedInstances.add(instance)

  instance.interceptors.request.use((config) => {
    try {
      ;(config as TrackedRequestConfig)._reactotronStopTimer = reactotron.startTimer()
    } catch {
      // Debug tooling must never break network requests.
    }
    return config
  })

  instance.interceptors.response.use(
    (response) => {
      try {
        logSuccess(response)
      } catch {
        // Ignore logging failures.
      }
      return response
    },
    (error: unknown) => {
      try {
        logError(error)
      } catch {
        // Ignore logging failures.
      }
      return Promise.reject(error)
    },
  )
}

export default reactotron
