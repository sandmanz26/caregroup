// Calendar-date helpers. Dates are plain 'YYYY-MM-DD' days derived with UTC day-number math —
// never `new Date('YYYY-MM-DD')` + local formatting — so results never shift with timezone.

export type DateString = string
/** Year-agnostic birthday as 'MM-DD'. */
export type MonthDay = string

const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const
const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
] as const
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'] as const

const MS_PER_DAY = 86_400_000
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

interface Ymd {
  year: number
  month: number
  day: number
}

function parseYmd(dateStr: string): Ymd | null {
  const match = DATE_RE.exec(dateStr)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!Number.isInteger(year) || month < 1 || month > 12 || day < 1 || day > 31) return null
  return { year, month, day }
}

function dayNumber(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY)
}

function toDayNumber(dateStr: string): number {
  const parts = parseYmd(dateStr)
  return parts ? dayNumber(parts.year, parts.month, parts.day) : Number.NaN
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function fromDayNumber(n: number): DateString {
  const d = new Date(n * MS_PER_DAY)
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`
}

/** True for a real calendar date ('2026-02-30' is rejected). */
export function isValidDateOnly(value: string): boolean {
  const parts = parseYmd(value)
  if (!parts) return false
  return fromDayNumber(dayNumber(parts.year, parts.month, parts.day)) === value
}

/** Converts an API 'YYYY-MM-DD' string into a UTC-midnight Date for Prisma @db.Date columns. */
export function parseDateOnly(dateStr: DateString): Date {
  return new Date(`${dateStr}T00:00:00.000Z`)
}

/** Converts a Prisma @db.Date value back into 'YYYY-MM-DD'. */
export function toDateOnly(value: Date): DateString {
  return value.toISOString().slice(0, 10)
}

/** Whole days from `dateStr` to `todayStr` (positive = dateStr is in the past). */
export function daysBetween(dateStr: DateString, todayStr: DateString = new Date().toISOString().slice(0, 10)): number {
  return toDayNumber(todayStr) - toDayNumber(dateStr)
}

export function shiftDate(dateStr: DateString, offsetDays: number): DateString {
  return fromDayNumber(toDayNumber(dateStr) + offsetDays)
}

/** "Kamis, 13 Agustus 2026". */
export function formatLongDate(dateStr: DateString): string {
  const parts = parseYmd(dateStr)
  if (!parts) return dateStr
  const weekday = new Date(dayNumber(parts.year, parts.month, parts.day) * MS_PER_DAY).getUTCDay()
  return `${DAY_NAMES[weekday]}, ${parts.day} ${MONTH_NAMES[parts.month - 1]} ${parts.year}`
}

/** "13 Agu". */
export function formatShortDate(dateStr: DateString): string {
  const parts = parseYmd(dateStr)
  if (!parts) return dateStr
  return `${parts.day} ${MONTH_SHORT[parts.month - 1]}`
}

/** Formats a "MM-DD" birth date as "20 Agustus" (year-agnostic). */
export function formatBirthDate(mmdd: MonthDay): string {
  const [month, day] = mmdd.split('-').map(Number)
  if (!month || !day || month < 1 || month > 12) return mmdd
  return `${day} ${MONTH_NAMES[month - 1]}`
}

/** A meeting counts toward attendance stats once its day has fully passed. */
export function isPastMeeting(dateStr: DateString, todayStr: DateString): boolean {
  return daysBetween(dateStr, todayStr) > 0
}

/** Leader/admin can only fill or edit a meeting's attendance for this many days after it happens. */
export const ATTENDANCE_EDIT_WINDOW_DAYS = 14

export function isAttendanceLocked(dateStr: DateString, todayStr: DateString): boolean {
  return daysBetween(dateStr, todayStr) > ATTENDANCE_EDIT_WINDOW_DAYS
}

export function attendanceEditDeadline(dateStr: DateString): DateString {
  return shiftDate(dateStr, ATTENDANCE_EDIT_WINDOW_DAYS)
}

export function isDateOnOrBefore(dateStr: DateString, todayStr: DateString): boolean {
  return daysBetween(dateStr, todayStr) >= 0
}

/** True for a real calendar "MM-DD" (rejects 02-30, 04-31, 13-01, ...). February allows the 29th. */
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const
const MONTH_DAY_RE = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

export function isValidMonthDay(value: string): boolean {
  if (!MONTH_DAY_RE.test(value)) return false
  const month = Number(value.slice(0, 2))
  const day = Number(value.slice(3, 5))
  return day <= (DAYS_IN_MONTH[month - 1] ?? 0)
}

/** Days until the next occurrence of a "MM-DD" birthday, rolling over to next year if passed. */
export function daysUntilBirthday(mmdd: MonthDay, todayStr: DateString): number {
  const [month, day] = mmdd.split('-').map(Number)
  const parts = parseYmd(todayStr)
  if (!month || !day || !parts) return Number.NaN
  const today = dayNumber(parts.year, parts.month, parts.day)
  let next = dayNumber(parts.year, month, day)
  if (next < today) next = dayNumber(parts.year + 1, month, day)
  return next - today
}

/** Options for a plain date window around today (future/past, inclusive of today). */
export function dateOptions(direction: 'future' | 'past', days: number, todayStr: DateString): DateString[] {
  const step = direction === 'future' ? 1 : -1
  return Array.from({ length: days }, (_, i) => shiftDate(todayStr, i * step))
}
