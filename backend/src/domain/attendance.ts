import { isAttendanceLocked, isPastMeeting, type DateString } from './date.js'
import { CG_MAX_MEMBERS, CG_MIN_MEMBERS } from './reference-data.js'

export interface MeetingLike {
  date: DateString
  attendance: Record<string, boolean>
}

/** Streak = consecutive past meetings attended, counting back from the most recent. */
export function computeAttendanceStats(meetings: readonly MeetingLike[], memberId: string, todayStr: DateString) {
  const past = meetings
    .filter((m) => isPastMeeting(m.date, todayStr))
    .sort((a, b) => b.date.localeCompare(a.date))

  let streak = 0
  for (const meeting of past) {
    if (meeting.attendance[memberId]) streak++
    else break
  }

  const totalHadir = past.filter((m) => m.attendance[memberId]).length
  return { streak, totalHadir, totalPertemuan: past.length }
}

export function hadirCount(attendance: Record<string, boolean>): number {
  return Object.values(attendance).filter(Boolean).length
}

export function sortMeetingsRecentFirst<T extends { date: DateString }>(meetings: readonly T[]): T[] {
  return [...meetings].sort((a, b) => b.date.localeCompare(a.date))
}

/**
 * The latest meeting that already happened, is still editable and has attendance recorded for fewer
 * members than the group has.
 */
export function latestIncompleteMeeting<T extends MeetingLike>(
  group: { meetings: readonly T[]; memberCount: number },
  todayStr: DateString,
): T | undefined {
  return sortMeetingsRecentFirst(group.meetings)
    .filter((m) => m.date <= todayStr && !isAttendanceLocked(m.date, todayStr))
    .find((m) => Object.keys(m.attendance).length < group.memberCount)
}

export function averageAttendancePct(
  group: { meetings: readonly MeetingLike[]; memberCount: number },
  todayStr: DateString,
): number | null {
  const past = group.meetings.filter((m) => isPastMeeting(m.date, todayStr))
  const totalSlots = past.length * group.memberCount
  if (totalSlots === 0) return null
  const totalPresent = past.reduce((sum, m) => sum + hadirCount(m.attendance), 0)
  return Math.round((totalPresent / totalSlots) * 100)
}

export type AttendanceBadgeColor = 'coklat' | 'hijaumuda' | 'good'

export function attendanceBadgeColor(pct: number): AttendanceBadgeColor {
  return pct < 50 ? 'coklat' : pct < 80 ? 'hijaumuda' : 'good'
}

export function avgAttendanceStatus(group: { meetings: readonly MeetingLike[]; memberCount: number }, todayStr: DateString) {
  const pct = averageAttendancePct(group, todayStr)
  return pct === null ? null : { pct, color: attendanceBadgeColor(pct) }
}

export type CapacityColor = 'coklat' | 'merah' | 'good'

export function capacityStatus(count: number): { color: CapacityColor; label: string } {
  if (count < CG_MIN_MEMBERS) return { color: 'coklat', label: 'Kekurangan anggota' }
  if (count >= CG_MAX_MEMBERS) return { color: 'merah', label: 'Siap membelah' }
  return { color: 'good', label: 'Anggota cukup' }
}
