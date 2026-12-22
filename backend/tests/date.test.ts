import { describe, expect, it } from 'vitest'
import {
  attendanceEditDeadline,
  dateOptions,
  daysBetween,
  daysUntilBirthday,
  formatBirthDate,
  formatLongDate,
  formatShortDate,
  isAttendanceLocked,
  isDateOnOrBefore,
  isPastMeeting,
  isValidDateOnly,
  isValidMonthDay,
  shiftDate,
} from '../src/domain/date.js'

describe('date helpers (timezone-independent)', () => {
  it('validates real calendar dates', () => {
    expect(isValidDateOnly('2026-08-13')).toBe(true)
    expect(isValidDateOnly('2024-02-29')).toBe(true)
    expect(isValidDateOnly('2026-02-29')).toBe(false)
    expect(isValidDateOnly('2026-02-30')).toBe(false)
    expect(isValidDateOnly('2026-13-01')).toBe(false)
    expect(isValidDateOnly('13-08-2026')).toBe(false)
  })

  it('formats dates in Indonesian', () => {
    expect(formatLongDate('2026-08-13')).toBe('Kamis, 13 Agustus 2026')
    expect(formatShortDate('2026-08-13')).toBe('13 Agu')
    expect(formatBirthDate('08-20')).toBe('20 Agustus')
  })

  it('shifts across month and year boundaries', () => {
    expect(shiftDate('2026-08-13', -13)).toBe('2026-07-31')
    expect(shiftDate('2026-01-01', -1)).toBe('2025-12-31')
    expect(shiftDate('2026-02-28', 1)).toBe('2026-03-01')
  })

  it('computes day differences with positive = past', () => {
    expect(daysBetween('2026-08-12', '2026-08-13')).toBe(1)
    expect(daysBetween('2026-08-13', '2026-08-13')).toBe(0)
    expect(daysBetween('2026-08-14', '2026-08-13')).toBe(-1)
  })

  it('knows past meetings and the 14-day attendance lock', () => {
    expect(isPastMeeting('2026-08-12', '2026-08-13')).toBe(true)
    expect(isPastMeeting('2026-08-13', '2026-08-13')).toBe(false)
    expect(isAttendanceLocked('2026-07-30', '2026-08-13')).toBe(false) // exactly 14 days ago
    expect(isAttendanceLocked('2026-07-29', '2026-08-13')).toBe(true)
    expect(attendanceEditDeadline('2026-07-30')).toBe('2026-08-13')
    expect(isDateOnOrBefore('2026-08-13', '2026-08-13')).toBe(true)
    expect(isDateOnOrBefore('2026-08-14', '2026-08-13')).toBe(false)
  })

  it('handles birthdays and month-day validation', () => {
    expect(isValidMonthDay('08-20')).toBe(true)
    expect(isValidMonthDay('02-29')).toBe(true)
    expect(isValidMonthDay('02-30')).toBe(false)
    expect(isValidMonthDay('13-01')).toBe(false)
    expect(daysUntilBirthday('08-14', '2026-08-13')).toBe(1)
    expect(daysUntilBirthday('08-13', '2026-08-13')).toBe(0)
    expect(daysUntilBirthday('08-12', '2026-08-13')).toBe(364)
  })

  it('builds past/future date windows including today', () => {
    expect(dateOptions('past', 3, '2026-08-13')).toEqual(['2026-08-13', '2026-08-12', '2026-08-11'])
    expect(dateOptions('future', 2, '2026-08-13')).toEqual(['2026-08-13', '2026-08-14'])
  })
})
