// Central input validators / normalizers. Applied at the store boundary (reducer handlers and the
// provider's async auth actions), never only in UI, so every write path gets the same rules.
import type { Result } from './types'

/** Max lengths (characters, after trimming) for free-text fields persisted by the app. */
export const LIMITS = {
  name: 80,
  nameMin: 2,
  phoneDigitsMin: 9,
  phoneDigitsMax: 14,
  address: 200,
  university: 100,
  prayer: 1000,
  comment: 500,
  reason: 500,
  note: 200,
  title: 120,
  topic: 120,
  description: 1000,
  location: 120,
  shortText: 200,
  jobdesk: 2000,
  passwordMin: 8,
  passwordMax: 128,
} as const

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩]/g

/** Strips control / bidi-override characters and surrounding whitespace. Keeps newlines when asked. */
export function cleanText(input: unknown, { multiline = false } = {}): string {
  if (typeof input !== 'string') return ''
  let out = input.replace(CONTROL_CHARS, '')
  if (!multiline) out = out.replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ')
  return out.trim()
}

/** Like cleanText but also cuts to `max` characters. For optional free text where a hard error would be hostile. */
export function clampText(input: unknown, max: number, opts: { multiline?: boolean } = {}): string {
  const clean = cleanText(input, opts)
  return clean.length > max ? clean.slice(0, max).trim() : clean
}

export function validateName(input: unknown): Result<{ value: string }> {
  const value = cleanText(input)
  if (value.length < LIMITS.nameMin) return { ok: false, error: 'Nama minimal 2 karakter.' }
  if (value.length > LIMITS.name) return { ok: false, error: `Nama maksimal ${LIMITS.name} karakter.` }
  return { ok: true, value }
}

/**
 * Canonical Indonesian mobile format: digits only, leading "0" (so "+62 812-3456-7890", "62812…" and
 * "0812 3456 7890" all become "081234567890"). Returns null when it can't be a phone number.
 */
export function normalizePhone(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!/^\+?[\d\s\-().]+$/.test(trimmed)) return null
  let digits = trimmed.replace(/\D/g, '')
  if (trimmed.startsWith('+')) {
    if (!digits.startsWith('62')) return null
    digits = `0${digits.slice(2)}`
  } else if (digits.startsWith('62')) {
    digits = `0${digits.slice(2)}`
  } else if (digits.startsWith('8')) {
    digits = `0${digits}`
  }
  if (!digits.startsWith('0')) return null
  if (digits.length < LIMITS.phoneDigitsMin || digits.length > LIMITS.phoneDigitsMax) return null
  return digits
}

export function validatePhone(input: unknown): Result<{ value: string }> {
  const value = normalizePhone(input)
  if (!value) return { ok: false, error: 'Nomor WA tidak valid. Contoh: 0812-3456-7890 atau +62 812 3456 7890.' }
  return { ok: true, value }
}

/** True when two phone strings denote the same number (tolerates dashes, spaces and +62 / 62 / 0). */
export function samePhone(a: string | null | undefined, b: string | null | undefined): boolean {
  const na = normalizePhone(a ?? '')
  const nb = normalizePhone(b ?? '')
  return na !== null && na === nb
}

export function validateText(
  input: unknown,
  label: string,
  max: number,
  { required = true, multiline = false }: { required?: boolean; multiline?: boolean } = {},
): Result<{ value: string }> {
  const value = cleanText(input, { multiline })
  if (!value) return required ? { ok: false, error: `${label} tidak boleh kosong.` } : { ok: true, value: '' }
  if (value.length > max) return { ok: false, error: `${label} maksimal ${max} karakter.` }
  return { ok: true, value }
}

/** Policy for NEW passwords: 8–128 chars with at least one letter and one digit. */
export function validateNewPassword(input: unknown): Result {
  if (typeof input !== 'string' || input.length < LIMITS.passwordMin) {
    return { ok: false, error: `Kata sandi baru minimal ${LIMITS.passwordMin} karakter.` }
  }
  if (input.length > LIMITS.passwordMax) return { ok: false, error: `Kata sandi maksimal ${LIMITS.passwordMax} karakter.` }
  if (!/[A-Za-z]/.test(input) || !/\d/.test(input)) {
    return { ok: false, error: 'Kata sandi harus mengandung huruf dan angka.' }
  }
  return { ok: true }
}

const BIRTHDAY_RE = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
/** Days per month for a year-agnostic birthday (February allows the 29th). */
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

/** True for a real calendar "MM-DD" (rejects 02-30, 04-31, 13-01, ...). */
export function isValidMonthDay(v: string): boolean {
  if (!BIRTHDAY_RE.test(v)) return false
  const month = Number(v.slice(0, 2))
  const day = Number(v.slice(3, 5))
  return day <= (DAYS_IN_MONTH[month - 1] ?? 0)
}

/** Optional year-agnostic birthday "MM-DD". Empty -> null. */
export function validateBirthDate(input: unknown): Result<{ value: string | null }> {
  const v = cleanText(input)
  if (!v) return { ok: true, value: null }
  if (!BIRTHDAY_RE.test(v)) return { ok: false, error: 'Tanggal lahir harus berformat BB-TT, misalnya 08-20.' }
  if (!isValidMonthDay(v)) return { ok: false, error: 'Tanggal lahir tidak ada di kalender, periksa bulan dan harinya.' }
  return { ok: true, value: v }
}

/** Inline form errors: the validator's message, or null when the value is fine (or optional and empty). */
export function fieldError(result: Result<unknown>): string | null {
  return result.ok ? null : result.error
}

/** Phone field error for forms; `required: false` lets an empty value pass. */
export function phoneError(input: unknown, { required = true }: { required?: boolean } = {}): string | null {
  if (typeof input === 'string' && !input.trim()) return required ? 'Nomor WA wajib diisi.' : null
  return fieldError(validatePhone(input))
}
