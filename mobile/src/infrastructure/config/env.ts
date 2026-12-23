import { z } from 'zod'

/**
 * Validates the public API base URL injected by Expo (`EXPO_PUBLIC_API_URL`).
 * Use `.env.local` (gitignored) for local development:
 *   iOS simulator     -> http://localhost:3000
 *   Android emulator  -> http://10.0.2.2:3000
 */
const apiUrlSchema = z
  .string({ error: 'EXPO_PUBLIC_API_URL belum diatur.' })
  .trim()
  .min(1, 'EXPO_PUBLIC_API_URL belum diatur.')
  .url('EXPO_PUBLIC_API_URL harus berupa URL yang valid, contoh http://localhost:3000.')

const parsed = apiUrlSchema.safeParse(process.env.EXPO_PUBLIC_API_URL)
if (!parsed.success) {
  throw new Error(parsed.error.issues[0]?.message ?? 'EXPO_PUBLIC_API_URL belum diatur.')
}

export const API_BASE_URL = parsed.data.replace(/\/+$/, '')
export const API_V1_URL = `${API_BASE_URL}/api/v1`

export const APP_CONFIG = {
  apiBaseUrl: API_BASE_URL,
  apiV1Url: API_V1_URL,
} as const
