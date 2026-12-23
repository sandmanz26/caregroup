import type {
  ActivityPhotoDetail,
  CareGroupDetail,
  CareGroupDirectoryItem,
  CareGroupStatistics,
  CareGroupSummary,
  MeetingDetail,
} from '@/domain/entities/careGroup'
import type { Member } from '@/domain/types'
import type {
  CareGroupDetailDto,
  CareGroupDirectoryItemDto,
  CareGroupStatisticsDto,
  CareGroupSummaryDto,
} from '../dto/careGroup'

export function toMember(dto: CareGroupDetailDto['members'][number]): Member {
  return {
    id: dto.id,
    name: dto.name,
    initials: dto.initials,
    role: dto.role,
    ...(dto.phone ? { phone: dto.phone } : {}),
    ...(dto.address ? { address: dto.address } : {}),
    ...(dto.university ? { university: dto.university } : {}),
    birthDate: dto.birthDate ?? null,
  }
}

export function toMeeting(dto: CareGroupDetailDto['meetings'][number]): MeetingDetail {
  return {
    id: dto.id,
    date: dto.date,
    topic: dto.topic,
    description: dto.description ?? '',
    attendance: dto.attendance,
    attendanceNotes: dto.attendanceNotes,
    locked: dto.locked,
  }
}

function toActivityPhoto(dto: CareGroupDetailDto['activityPhotos'][number]): ActivityPhotoDetail {
  return {
    id: dto.id,
    caption: dto.caption,
    url: dto.url ?? null,
    date: dto.date,
  }
}

export function toCareGroupSummary(dto: CareGroupSummaryDto): CareGroupSummary {
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    quote: dto.quote,
    description: dto.description,
    category: dto.category,
    leaderId: dto.leaderId,
    leaderName: dto.leaderName,
    coachId: dto.coachId,
    coachName: dto.coachName,
    meetingDay: dto.meetingDay,
    meetingTime: dto.meetingTime,
    meetingLocation: dto.meetingLocation,
    frequency: dto.frequency,
    memberCount: dto.memberCount,
    capacity: dto.capacity,
  }
}

export function toCareGroupDetail(dto: CareGroupDetailDto): CareGroupDetail {
  return {
    ...toCareGroupSummary(dto),
    pengurusJobdesk: dto.pengurusJobdesk,
    members: dto.members.map(toMember),
    meetings: dto.meetings.map(toMeeting),
    activityPhotos: dto.activityPhotos.map(toActivityPhoto),
    avgAttendance: dto.avgAttendance,
  }
}

export function toCareGroupDirectoryItem(dto: CareGroupDirectoryItemDto): CareGroupDirectoryItem {
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    category: dto.category,
    leaderName: dto.leaderName,
    coachName: dto.coachName,
    memberCount: dto.memberCount,
    capacity: dto.capacity,
  }
}

export function toCareGroupStatistics(dto: CareGroupStatisticsDto): CareGroupStatistics {
  return {
    groups: dto.groups,
    totalMembers: dto.totalMembers,
    avgAttendancePct: dto.avgAttendancePct,
    perGroupAttendance: dto.perGroupAttendance,
    bertumbuh: dto.bertumbuh,
    beranting: dto.beranting,
    berakar: dto.berakar,
    membersWithAccount: dto.membersWithAccount,
  }
}
