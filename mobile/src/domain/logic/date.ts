// Calendar-date helpers. Everything is derived from the 'YYYY-MM-DD' string parts with integer
// math (UTC day numbers) — never `new Date(localString)` — so results cannot shift with the device
// time zone, and formatting uses fixed Indonesian name tables instead of Intl, so output never
// depends on the device locale (Hermes' Intl id-ID support is not relied upon).
import type { DateString, MonthDay } from '../types'

/** Fixed "today" for this prototype — there is no backend clock to sync against. */
export const TODAY: DateString = '2026-08-13'

const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const
const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
] as const
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'] as const

const MS_PER_DAY = 86_400_000

interface Ymd {
  year: number
  month: number // 1-12
  day: number
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/

/** Parses the leading 'YYYY-MM-DD' of a string (so ISO timestamps are accepted too). */
function parseYmd(dateStr: string): Ymd | null {
  const m = DATE_RE.exec(dateStr)
  if (!m) return null
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) }
}

/** Days since the Unix epoch for a calendar date (time-zone independent). */
function dayNumber(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY)
}

function toDayNumber(dateStr: string): number {
  const p = parseYmd(dateStr)
  return p ? dayNumber(p.year, p.month, p.day) : Number.NaN
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function fromDayNumber(n: number): DateString {
  const d = new Date(n * MS_PER_DAY)
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`
}

/** Whole days from `dateStr` to `todayStr` (positive = dateStr is in the past). */
export function daysBetween(dateStr: DateString, todayStr: DateString = TODAY): number {
  return toDayNumber(todayStr) - toDayNumber(dateStr)
}

export function shiftDate(dateStr: DateString, offsetDays: number): DateString {
  return fromDayNumber(toDayNumber(dateStr) + offsetDays)
}

/** "Kamis, 13 Agustus 2026". Returns the input unchanged if it is not a date. */
export function formatLongDate(dateStr: DateString): string {
  const p = parseYmd(dateStr)
  if (!p) return dateStr
  const weekday = new Date(dayNumber(p.year, p.month, p.day) * MS_PER_DAY).getUTCDay()
  return `${DAY_NAMES[weekday]}, ${p.day} ${MONTH_NAMES[p.month - 1]} ${p.year}`
}

/** "13 Agu". */
export function formatShortDate(dateStr: DateString): string {
  const p = parseYmd(dateStr)
  if (!p) return dateStr
  return `${p.day} ${MONTH_SHORT[p.month - 1]}`
}

/** Formats a "MM-DD" birth date as "20 Agustus" (year-agnostic). */
export function formatBirthDate(mmdd: MonthDay): string {
  const [month, day] = mmdd.split('-').map(Number)
  if (!month || !day || month < 1 || month > 12) return mmdd
  return `${day} ${MONTH_NAMES[month - 1]}`
}

export function greetingForHour(hour: number): string {
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

/** The prototype's fixed clock is 09:00 on TODAY. */
export const DEMO_HOUR = 9

/** "Selamat pagi, Calvin" — first name only. */
export function greeting(fullName: string, hour: number = DEMO_HOUR): string {
  const first = fullName.trim().split(/\s+/)[0] ?? ''
  return `${greetingForHour(hour)}, ${first}`
}

/**
 * First name for the greeting. Pastors ("Pdt. Calvin Wijaya") keep their title: "Pdt. Calvin".
 * `greeting()` above is the plain first-word variant.
 */
export function greetingName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/)
  if (parts[0] === 'Pdt.' && parts[1]) return `Pdt. ${parts[1]}`
  return parts[0] ?? ''
}

/**
 * Options for a plain date select (no native date-picker dependency): `days` consecutive days
 * starting today and going `future` or `past`. `includeValue` keeps an already-saved date selectable
 * even when it falls outside the window.
 */
export function dateOptions(
  direction: 'future' | 'past',
  days: number,
  { includeValue, todayStr = TODAY }: { includeValue?: DateString; todayStr?: DateString } = {},
): { value: DateString; label: string }[] {
  const step = direction === 'future' ? 1 : -1
  const dates: DateString[] = Array.from({ length: days }, (_, i) => shiftDate(todayStr, i * step))
  if (includeValue && !dates.includes(includeValue)) dates.unshift(includeValue)
  return dates.map((d) => ({ value: d, label: formatLongDate(d) }))
}

/** Inclusive 7-day window ending today — used for the Kehadiran tab's "last week" view. */
export function isWithinLastWeek(dateStr: DateString, todayStr: DateString = TODAY): boolean {
  const diff = daysBetween(dateStr, todayStr)
  return diff >= 0 && diff <= 6
}

/** A meeting counts toward attendance stats once its day has fully passed. */
export function isPastMeeting(dateStr: DateString, todayStr: DateString = TODAY): boolean {
  return daysBetween(dateStr, todayStr) > 0
}

/** Leader/admin can only fill or edit a meeting's attendance for this many days after it happens. */
export const ATTENDANCE_EDIT_WINDOW_DAYS = 14

export function isAttendanceLocked(dateStr: DateString, todayStr: DateString = TODAY): boolean {
  return daysBetween(dateStr, todayStr) > ATTENDANCE_EDIT_WINDOW_DAYS
}

export function attendanceEditDeadline(dateStr: DateString): DateString {
  return shiftDate(dateStr, ATTENDANCE_EDIT_WINDOW_DAYS)
}

/** Days until the next occurrence of a "MM-DD" birthday, rolling over to next year if already passed. */
export function daysUntilBirthday(mmdd: MonthDay, todayStr: DateString = TODAY): number {
  const [month, day] = mmdd.split('-').map(Number)
  const t = parseYmd(todayStr)
  if (!month || !day || !t) return Number.NaN
  const today = dayNumber(t.year, t.month, t.day)
  let next = dayNumber(t.year, month, day)
  if (next < today) next = dayNumber(t.year + 1, month, day)
  return next - today
}
