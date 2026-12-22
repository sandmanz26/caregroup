import { describe, expect, it } from 'vitest'
import {
  attendanceBadgeColor,
  averageAttendancePct,
  capacityStatus,
  computeAttendanceStats,
  hadirCount,
  latestIncompleteMeeting,
} from '../src/domain/attendance.js'

const meetings: { date: string; attendance: Record<string, boolean> }[] = [
  { date: '2026-07-16', attendance: { m1: true, m2: true, m3: true } },
  { date: '2026-07-30', attendance: { m1: true, m2: true, m3: false } },
  { date: '2026-08-09', attendance: { m1: true, m2: false, m3: true } },
  { date: '2026-08-13', attendance: {} },
]

describe('attendance rules', () => {
  it('computes streak from consecutive past meetings only', () => {
    expect(computeAttendanceStats(meetings, 'm1', '2026-08-13')).toEqual({
      streak: 3,
      totalHadir: 3,
      totalPertemuan: 3,
    })
    expect(computeAttendanceStats(meetings, 'm2', '2026-08-13')).toEqual({
      streak: 0,
      totalHadir: 2,
      totalPertemuan: 3,
    })
    expect(computeAttendanceStats(meetings, 'm3', '2026-08-13')).toEqual({
      streak: 1,
      totalHadir: 2,
      totalPertemuan: 3,
    })
  })

  it('counts present members and averages past meetings', () => {
    expect(hadirCount(meetings[0]!.attendance)).toBe(3)
    expect(averageAttendancePct({ meetings, memberCount: 3 }, '2026-08-13')).toBe(78)
  })

  it('finds the latest editable incomplete meeting', () => {
    const group = {
      meetings: [
        ...meetings,
        { date: '2026-07-20', attendance: { m1: true, m2: false, m3: true } }, // locked (>14 days)
      ],
      memberCount: 3,
    }
    expect(latestIncompleteMeeting(group, '2026-08-13')?.date).toBe('2026-08-13')
  })

  it('maps attendance color and capacity status', () => {
    expect(attendanceBadgeColor(49)).toBe('coklat')
    expect(attendanceBadgeColor(50)).toBe('hijaumuda')
    expect(attendanceBadgeColor(80)).toBe('good')
    expect(capacityStatus(3).color).toBe('coklat')
    expect(capacityStatus(4).color).toBe('good')
    expect(capacityStatus(15).color).toBe('merah')
  })
})
