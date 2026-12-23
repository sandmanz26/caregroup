import type { AttendanceStats, CareGroup, DateString, Meeting, Member } from '../types'
import { attendanceEditDeadline, isAttendanceLocked, isPastMeeting, TODAY } from './date'

/**
 * Streak = consecutive past meetings attended, counting back from the most recent.
 * Breaks on the first miss; meetings that haven't happened yet don't count either way.
 */
export function computeAttendanceStats(
  meetings: readonly Meeting[],
  memberId: string,
  todayStr: DateString = TODAY,
): AttendanceStats {
  const past = meetings
    .filter((m) => isPastMeeting(m.date, todayStr))
    .sort((a, b) => b.date.localeCompare(a.date))

  let streak = 0
  for (const m of past) {
    if (m.attendance[memberId]) streak++
    else break
  }

  const totalHadir = past.filter((m) => m.attendance[memberId]).length

  return { streak, totalHadir, totalPertemuan: past.length }
}

/** Number of members marked present at a meeting. */
export function hadirCount(meeting: Pick<Meeting, 'attendance'>): number {
  return Object.values(meeting.attendance).filter(Boolean).length
}

/** Meetings newest first (does not mutate). */
export function sortMeetingsRecentFirst(meetings: readonly Meeting[]): Meeting[] {
  return [...meetings].sort((a, b) => b.date.localeCompare(a.date))
}

/** Members to list: everyone, or only `memberId` when a filter is set. */
export function filterMembers(members: readonly Member[], memberId: string): Member[] {
  return memberId ? members.filter((m) => m.id === memberId) : [...members]
}

/** What an attendance card shows about one meeting. */
export interface AttendanceMeetingView {
  hadirCount: number
  totalMembers: number
  /** The 14-day edit window has closed. */
  locked: boolean
  /** Last day the leader can still edit. */
  editDeadline: DateString
}

export function attendanceMeetingView(
  meeting: Pick<Meeting, 'date' | 'attendance'>,
  totalMembers: number,
  todayStr: DateString = TODAY,
): AttendanceMeetingView {
  return {
    hadirCount: hadirCount(meeting),
    totalMembers,
    locked: isAttendanceLocked(meeting.date, todayStr),
    editDeadline: attendanceEditDeadline(meeting.date),
  }
}

/**
 * The latest meeting that has already happened, is still editable and has attendance recorded for
 * fewer members than the group has. Drives the leader's reminder card and notification.
 */
export function latestIncompleteMeeting(
  group: Pick<CareGroup, 'meetings' | 'members'>,
  todayStr: DateString = TODAY,
): Meeting | undefined {
  return sortMeetingsRecentFirst(group.meetings)
    .filter((m) => m.date <= todayStr && !isAttendanceLocked(m.date, todayStr))
    .find((m) => Object.keys(m.attendance).length < group.members.length)
}

export type AttendanceBadgeColor = 'coklat' | 'hijaumuda' | 'good'

export function attendanceBadgeColor(pct: number): AttendanceBadgeColor {
  return pct < 50 ? 'coklat' : pct < 80 ? 'hijaumuda' : 'good'
}

/** Average meeting attendance of a group over past meetings, as a rounded percentage. */
export function averageAttendancePct(
  group: Pick<CareGroup, 'meetings' | 'members'>,
  todayStr: DateString = TODAY,
): number | null {
  const past = group.meetings.filter((meeting) => isPastMeeting(meeting.date, todayStr))
  const totalSlots = past.length * group.members.length
  if (totalSlots === 0) return null
  const totalPresent = past.reduce((sum, meeting) => sum + Object.values(meeting.attendance).filter(Boolean).length, 0)
  return Math.round((totalPresent / totalSlots) * 100)
}

export function avgAttendanceStatus(
  group: Pick<CareGroup, 'meetings' | 'members'>,
  todayStr: DateString = TODAY,
): { pct: number; color: AttendanceBadgeColor } | null {
  const pct = averageAttendancePct(group, todayStr)
  return pct === null ? null : { pct, color: attendanceBadgeColor(pct) }
}
