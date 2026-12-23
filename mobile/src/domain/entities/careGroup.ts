import type {
  ActivityPhoto,
  CareGroup,
  CareGroupCategory,
  CapacityStatus,
  Member,
  MemberRole,
  Meeting,
  TierCoverage,
} from '../types'

export interface CareGroupSummary {
  id: string
  code: string
  name: string
  quote: string
  description: string
  category: CareGroupCategory
  leaderId: string | null
  leaderName: string
  coachId: string | null
  coachName: string
  meetingDay: string
  meetingTime: string
  meetingLocation: string
  frequency: string
  memberCount: number
  capacity: CapacityStatus
}

export interface CareGroupDirectoryItem {
  id: string
  code: string
  name: string
  category: CareGroupCategory
  leaderName: string
  coachName: string
  memberCount: number
  capacity: CapacityStatus
}

export interface MeetingDetail extends Meeting {
  /** True when attendance edits are locked (>14 days after the meeting). */
  locked: boolean
}

export interface ActivityPhotoDetail extends ActivityPhoto {
  url?: string | null
}

export interface CareGroupDetail extends CareGroup {
  meetings: MeetingDetail[]
  activityPhotos: ActivityPhotoDetail[]
  memberCount: number
  capacity: CapacityStatus
  avgAttendance: { pct: number; color: 'coklat' | 'hijaumuda' | 'good' } | null
  pengurusJobdesk: string[]
}

export interface CareGroupStatisticGroup {
  id: string
  name: string
  memberCount: number
  averageAttendancePct: number | null
}

export interface CareGroupStatistics {
  groups: CareGroupStatisticGroup[]
  totalMembers: number
  avgAttendancePct: number | null
  perGroupAttendance: { id: string; name: string; pct: number | null }[]
  bertumbuh: TierCoverage
  beranting: TierCoverage
  berakar: TierCoverage
  membersWithAccount: number
}

export interface PromoteGrant {
  alreadyHadAccount: boolean
  password: string | null
}

export interface PromoteMemberResult {
  member: Member
  newRole: MemberRole
  grant: PromoteGrant | null
}

export type { Member }
