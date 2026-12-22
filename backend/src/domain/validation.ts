// Central input validators / normalizers. Services must call these — never trust controllers alone.

import { isValidMonthDay } from './date.js'

export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string }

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
  availability: 500,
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

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g

/** Strips control / bidi-override characters and surrounding whitespace. Keeps newlines when asked. */
export function cleanText(input: unknown, { multiline = false }: { multiline?: boolean } = {}): string {
  if (typeof input !== 'string') return ''
  let out = input.replace(CONTROL_CHARS, '')
  if (!multiline) out = out.replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ')
  return out.trim()
}

/** Like cleanText but also cuts to `max` characters. */
export function clampText(input: unknown, max: number, opts: { multiline?: boolean } = {}): string {
  const clean = cleanText(input, opts)
  return clean.length > max ? clean.slice(0, max).trim() : clean
}

export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
}

export function validateName(input: unknown): Result<string> {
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

export function validatePhone(input: unknown): Result<string> {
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
): Result<string> {
  const value = cleanText(input, { multiline })
  if (!value) return required ? { ok: false, error: `${label} tidak boleh kosong.` } : { ok: true, value: '' }
  if (value.length > max) return { ok: false, error: `${label} maksimal ${max} karakter.` }
  return { ok: true, value }
}

/** Policy for NEW passwords: 8–128 chars with at least one letter and one digit. */
export function validateNewPassword(input: unknown): Result<string> {
  if (typeof input !== 'string' || input.length < LIMITS.passwordMin) {
    return { ok: false, error: `Kata sandi baru minimal ${LIMITS.passwordMin} karakter.` }
  }
  if (input.length > LIMITS.passwordMax) {
    return { ok: false, error: `Kata sandi maksimal ${LIMITS.passwordMax} karakter.` }
  }
  if (!/[A-Za-z]/.test(input) || !/\d/.test(input)) {
    return { ok: false, error: 'Kata sandi harus mengandung huruf dan angka.' }
  }
  return { ok: true, value: input }
}

/** Optional year-agnostic birthday "MM-DD". Empty -> null. */
export function validateBirthDate(input: unknown): Result<string | null> {
  if (input === null || input === undefined) return { ok: true, value: null }
  const v = cleanText(input)
  if (!v) return { ok: true, value: null }
  if (!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)) {
    return { ok: false, error: 'Tanggal lahir harus berformat BB-TT, misalnya 08-20.' }
  }
  if (!isValidMonthDay(v)) {
    return { ok: false, error: 'Tanggal lahir tidak ada di kalender, periksa bulan dan harinya.' }
  }
  return { ok: true, value: v }
}
