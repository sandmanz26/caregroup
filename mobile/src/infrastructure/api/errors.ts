import { isAxiosError } from 'axios'
import type { ZodType } from 'zod'
import { z } from 'zod'

export interface ApiErrorOptions {
  status?: number
  code?: string
  details?: unknown
  retryAfterSec?: number
}

/** Normalized error crossing the infrastructure boundary. */
export class ApiError extends Error {
  readonly status?: number
  readonly code: string
  readonly details?: unknown
  readonly retryAfterSec?: number

  constructor(message: string, options: ApiErrorOptions = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code ?? 'API_ERROR'
    this.details = options.details
    this.retryAfterSec = options.retryAfterSec
  }
}

interface BackendErrorEnvelope {
  error?: {
    code?: unknown
    message?: unknown
    details?: unknown
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (isAxiosError(error)) {
    const status = error.response?.status
    const envelope = error.response?.data as BackendErrorEnvelope | undefined
    const backend = envelope?.error
    const code = typeof backend?.code === 'string' ? backend.code : status ? `HTTP_${status}` : 'NETWORK_ERROR'
    const message =
      typeof backend?.message === 'string' && backend.message.trim()
        ? backend.message
        : error.code === 'ECONNABORTED'
          ? 'Permintaan ke server terlalu lama. Coba lagi.'
          : 'Tidak dapat terhubung ke server. Periksa koneksi internetmu.'

    let retryAfterSec: number | undefined
    if (backend?.details && typeof backend.details === 'object') {
      const raw = (backend.details as { retryAfterSec?: unknown }).retryAfterSec
      if (typeof raw === 'number') retryAfterSec = raw
    }
    if (retryAfterSec === undefined) {
      const header = error.response?.headers?.['retry-after']
      const value = Array.isArray(header) ? header[0] : header
      if (value && /^\d+$/.test(String(value))) retryAfterSec = Number(value)
    }

    return new ApiError(message, {
      status,
      code,
      details: backend?.details,
      retryAfterSec,
    })
  }

  return new ApiError('Terjadi kesalahan tak terduga. Coba lagi.', { code: 'UNKNOWN_ERROR' })
}

export function parseApiResponse<T>(schema: ZodType<T>, payload: unknown): T {
  const parsed = z.object({ data: schema }).safeParse(payload)
  if (!parsed.success) {
    throw new ApiError('Respons server tidak sesuai format yang diharapkan.', {
      code: 'INVALID_RESPONSE',
      details: parsed.error.issues,
    })
  }
  return parsed.data.data
}

export function parseApiInput<T>(schema: ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    throw new ApiError(first?.message ?? 'Data yang dikirim tidak valid.', {
      status: 400,
      code: 'VALIDATION_ERROR',
      details: parsed.error.issues,
    })
  }
  return parsed.data
}
