import type { Prisma, Role } from '@prisma/client'
import { isAttendanceLocked, toDateOnly } from '../../domain/date.js'
import { avgAttendanceStatus, capacityStatus } from '../../domain/attendance.js'
import { DEFAULT_PENGURUS_JOBDESK } from '../../domain/reference-data.js'

export type CareGroupWithSummary = Prisma.CareGroupGetPayload<{
  include: {
    leader: { select: { id: true; name: true } }
    coach: { select: { id: true; name: true } }
    _count: { select: { members: true } }
  }
}>

export type CareGroupWithDetail = Prisma.CareGroupGetPayload<{
  include: {
    leader: { select: { id: true; name: true } }
    coach: { select: { id: true; name: true } }
    members: true
    meetings: { include: { attendances: true } }
    activityPhotos: true
  }
}>

export function normalizeJobdesk(value: Prisma.JsonValue | null): string[] {
  if (!Array.isArray(value)) return [...DEFAULT_PENGURUS_JOBDESK]
  const items = value.filter((item): item is string => typeof item === 'string')
  return items.length > 0 ? items : []
}

export function toMemberDto(
  member: {
    id: string
    name: string
    initials: string
    role: string
    phone?: string | null
    address?: string | null
    university?: string | null
    birthDate?: string | null
  },
  options: { includeContact: boolean; phoneOnly?: boolean },
) {
  const base = {
    id: member.id,
    name: member.name,
    initials: member.initials,
    role: member.role,
    birthDate: member.birthDate ?? null,
  }
  if (!options.includeContact) return base
  if (options.phoneOnly) {
    return { ...base, phone: member.phone ?? null }
  }
  return {
    ...base,
    phone: member.phone ?? null,
    address: member.address ?? null,
    university: member.university ?? null,
  }
}

export function toMeetingDto(
  meeting: {
    id: string
    date: Date
    topic: string
    description: string | null
    attendances: { memberId: string; present: boolean; note: string | null }[]
  },
  todayStr: string,
) {
  const date = toDateOnly(meeting.date)
  const attendance: Record<string, boolean> = {}
  const attendanceNotes: Record<string, string> = {}
  for (const row of meeting.attendances) {
    attendance[row.memberId] = row.present
    if (row.note) attendanceNotes[row.memberId] = row.note
  }
  return {
    id: meeting.id,
    date,
    topic: meeting.topic,
    description: meeting.description ?? '',
    attendance,
    attendanceNotes,
    locked: isAttendanceLocked(date, todayStr),
  }
}

export function toActivityPhotoDto(photo: { id: string; caption: string; url?: string | null; date: Date }) {
  return { id: photo.id, caption: photo.caption, url: photo.url ?? null, date: toDateOnly(photo.date) }
}

export function toCareGroupSummary(group: CareGroupWithSummary) {
  const memberCount = group._count.members
  return {
    id: group.id,
    code: group.code,
    name: group.name,
    quote: group.quote ?? '',
    description: group.description ?? '',
    category: group.category,
    leaderId: group.leaderMemberId,
    leaderName: group.leader?.name ?? 'Belum ditentukan',
    coachId: group.coachId,
    coachName: group.coach?.name ?? 'Belum ditentukan',
    meetingDay: group.meetingDay,
    meetingTime: group.meetingTime,
    meetingLocation: group.meetingLocation,
    frequency: group.frequency,
    memberCount,
    capacity: capacityStatus(memberCount),
  }
}

export function toDirectoryItem(group: CareGroupWithSummary) {
  const memberCount = group._count.members
  return {
    id: group.id,
    code: group.code,
    name: group.name,
    category: group.category,
    leaderName: group.leader?.name ?? 'Belum ditentukan',
    coachName: group.coach?.name ?? 'Belum ditentukan',
    memberCount,
    capacity: capacityStatus(memberCount),
  }
}

export function toCareGroupDetail(group: CareGroupWithDetail, viewerRole: Role, todayStr: string) {
  const includeContact = viewerRole === 'admin' || viewerRole === 'coach' || viewerRole === 'super_admin'
  const meetings = [...group.meetings]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .map((meeting) => toMeetingDto(meeting, todayStr))
  const avgStatus = avgAttendanceStatus(
    {
      meetings: meetings.map((meeting) => ({ date: meeting.date, attendance: meeting.attendance })),
      memberCount: group.members.length,
    },
    todayStr,
  )
  return {
    ...toCareGroupSummary({
      ...group,
      leader: group.leader,
      coach: group.coach,
      _count: { members: group.members.length },
    }),
    pengurusJobdesk: normalizeJobdesk(group.pengurusJobdesk),
    members: group.members
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((member) =>
        toMemberDto(
          member,
          includeContact
            ? { includeContact: true }
            : member.role === 'Leader'
              ? { includeContact: true, phoneOnly: true }
              : { includeContact: false },
        ),
      ),
    meetings,
    activityPhotos: [...group.activityPhotos]
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .map(toActivityPhotoDto),
    avgAttendance: avgStatus,
  }
}
