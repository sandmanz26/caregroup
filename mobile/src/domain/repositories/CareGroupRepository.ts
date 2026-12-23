import type {
  CareGroupDetail,
  CareGroupDirectoryItem,
  CareGroupStatistics,
  CareGroupSummary,
  MeetingDetail,
  PromoteMemberResult,
} from '../entities/careGroup'
import type { CareGroupCategory, Member } from '../types'

export interface AttendanceInput {
  present?: boolean
  note?: string | null
}

export interface MeetingInput {
  date: string
  topic: string
  description?: string | null
}

export interface AddMemberInput {
  name: string
  phone?: string
  address?: string
  university?: string
  birthDate?: string
}

export interface CreateCareGroupInput {
  name?: string
  category: CareGroupCategory
  leaderName: string
  meetingDay: string
  meetingTime: string
  meetingLocation: string
  frequency: string
}

export interface CareGroupRepository {
  listCareGroups(): Promise<CareGroupSummary[]>
  listCareGroupDetails(): Promise<CareGroupDetail[]>
  getDirectory(): Promise<CareGroupDirectoryItem[]>
  getDetail(groupId: string): Promise<CareGroupDetail>
  getStatistics(): Promise<CareGroupStatistics>
  updateAttendance(groupId: string, meetingId: string, memberId: string, input: AttendanceInput): Promise<void>
  addMeeting(groupId: string, input: MeetingInput): Promise<MeetingDetail>
  updateMeeting(groupId: string, meetingId: string, input: MeetingInput): Promise<MeetingDetail>
  setDescription(groupId: string, description: string): Promise<CareGroupDetail>
  setJobdesk(groupId: string, items: string[]): Promise<string[]>
  addMember(groupId: string, input: AddMemberInput): Promise<Member>
  promoteMember(groupId: string, memberId: string): Promise<PromoteMemberResult>
  createCareGroup(input: CreateCareGroupInput): Promise<CareGroupDetail>
  assignLeader(groupId: string, memberId: string): Promise<CareGroupDetail>
  assignCoach(groupId: string, coachId: string | null): Promise<CareGroupDetail>
  moveMember(groupId: string, memberId: string, toGroupId: string): Promise<Member>
}
