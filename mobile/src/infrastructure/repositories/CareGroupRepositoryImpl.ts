import { z } from 'zod'
import type {
  CareGroupDetail,
  CareGroupDirectoryItem,
  CareGroupStatistics,
  CareGroupSummary,
  MeetingDetail,
  PromoteMemberResult,
} from '@/domain/entities/careGroup'
import type {
  AddMemberInput,
  AttendanceInput,
  CareGroupRepository,
  CreateCareGroupInput,
  MeetingInput,
} from '@/domain/repositories/CareGroupRepository'
import type { Member } from '@/domain/types'
import { apiClient } from '@/infrastructure/api/client'
import {
  attendanceUpdateRequestSchema,
  addMemberRequestSchema,
  assignCoachRequestSchema,
  assignLeaderRequestSchema,
  attendanceUpdateResultSchema,
  careGroupDetailSchema,
  careGroupDirectoryItemSchema,
  careGroupStatisticsSchema,
  careGroupSummarySchema,
  createCareGroupRequestSchema,
  jobdeskResultSchema,
  meetingRequestSchema,
  meetingSchema,
  memberSchema,
  moveMemberRequestSchema,
  promoteMemberResultSchema,
  setDescriptionRequestSchema,
  setJobdeskRequestSchema,
} from '@/infrastructure/api/dto/careGroup'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import {
  toCareGroupDetail,
  toCareGroupDirectoryItem,
  toCareGroupStatistics,
  toCareGroupSummary,
  toMeeting,
  toMember,
} from '@/infrastructure/api/mappers/careGroupMapper'

export const careGroupRepository: CareGroupRepository = {
  async listCareGroups(): Promise<CareGroupSummary[]> {
    const response = await apiClient.get('/care-groups')
    const data = parseApiResponse(z.array(careGroupSummarySchema), response.data)
    return data.map(toCareGroupSummary)
  },

  async listCareGroupDetails(): Promise<CareGroupDetail[]> {
    const summaries = await this.listCareGroups()
    return Promise.all(summaries.map((summary) => this.getDetail(summary.id)))
  },

  async getDirectory(): Promise<CareGroupDirectoryItem[]> {
    const response = await apiClient.get('/care-groups/directory')
    const data = parseApiResponse(z.array(careGroupDirectoryItemSchema), response.data)
    return data.map(toCareGroupDirectoryItem)
  },

  async getDetail(groupId: string): Promise<CareGroupDetail> {
    const response = await apiClient.get(`/care-groups/${encodeURIComponent(groupId)}`)
    const data = parseApiResponse(careGroupDetailSchema, response.data)
    return toCareGroupDetail(data)
  },

  async getStatistics(): Promise<CareGroupStatistics> {
    const response = await apiClient.get('/care-groups/statistics')
    const data = parseApiResponse(careGroupStatisticsSchema, response.data)
    return toCareGroupStatistics(data)
  },

  async updateAttendance(groupId: string, meetingId: string, memberId: string, input: AttendanceInput): Promise<void> {
    const payload = parseApiInput(attendanceUpdateRequestSchema, input)
    const response = await apiClient.patch(
      `/care-groups/${encodeURIComponent(groupId)}/meetings/${encodeURIComponent(meetingId)}/attendance/${encodeURIComponent(memberId)}`,
      payload,
    )
    parseApiResponse(attendanceUpdateResultSchema, response.data)
  },

  async addMeeting(groupId: string, input: MeetingInput): Promise<MeetingDetail> {
    const payload = parseApiInput(meetingRequestSchema, input)
    const response = await apiClient.post(`/care-groups/${encodeURIComponent(groupId)}/meetings`, payload)
    const data = parseApiResponse(meetingSchema, response.data)
    return toMeeting(data)
  },

  async updateMeeting(groupId: string, meetingId: string, input: MeetingInput): Promise<MeetingDetail> {
    const payload = parseApiInput(meetingRequestSchema, input)
    const response = await apiClient.patch(
      `/care-groups/${encodeURIComponent(groupId)}/meetings/${encodeURIComponent(meetingId)}`,
      payload,
    )
    const data = parseApiResponse(meetingSchema, response.data)
    return toMeeting(data)
  },

  async setDescription(groupId: string, description: string): Promise<CareGroupDetail> {
    const payload = parseApiInput(setDescriptionRequestSchema, { description })
    const response = await apiClient.put(`/care-groups/${encodeURIComponent(groupId)}/description`, payload)
    const data = parseApiResponse(careGroupDetailSchema, response.data)
    return toCareGroupDetail(data)
  },

  async setJobdesk(groupId: string, items: string[]): Promise<string[]> {
    const payload = parseApiInput(setJobdeskRequestSchema, { items })
    const response = await apiClient.put(`/care-groups/${encodeURIComponent(groupId)}/jobdesk`, payload)
    const data = parseApiResponse(jobdeskResultSchema, response.data)
    return data.pengurusJobdesk
  },

  async addMember(groupId: string, input: AddMemberInput): Promise<Member> {
    const payload = parseApiInput(addMemberRequestSchema, input)
    const response = await apiClient.post(`/care-groups/${encodeURIComponent(groupId)}/members`, payload)
    const data = parseApiResponse(memberSchema, response.data)
    return toMember(data)
  },

  async promoteMember(groupId: string, memberId: string): Promise<PromoteMemberResult> {
    const response = await apiClient.post(
      `/care-groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}/promote`,
    )
    const data = parseApiResponse(promoteMemberResultSchema, response.data)
    return {
      member: toMember(data.member),
      newRole: data.newRole,
      grant: data.grant,
    }
  },

  async createCareGroup(input: CreateCareGroupInput): Promise<CareGroupDetail> {
    const payload = parseApiInput(createCareGroupRequestSchema, input)
    const response = await apiClient.post('/care-groups', payload)
    const data = parseApiResponse(careGroupDetailSchema, response.data)
    return toCareGroupDetail(data)
  },

  async assignLeader(groupId: string, memberId: string): Promise<CareGroupDetail> {
    const payload = parseApiInput(assignLeaderRequestSchema, { memberId })
    const response = await apiClient.patch(`/care-groups/${encodeURIComponent(groupId)}/leader`, payload)
    const data = parseApiResponse(careGroupDetailSchema, response.data)
    return toCareGroupDetail(data)
  },

  async assignCoach(groupId: string, coachId: string | null): Promise<CareGroupDetail> {
    const payload = parseApiInput(assignCoachRequestSchema, { coachId })
    const response = await apiClient.patch(`/care-groups/${encodeURIComponent(groupId)}/coach`, payload)
    const data = parseApiResponse(careGroupDetailSchema, response.data)
    return toCareGroupDetail(data)
  },

  async moveMember(groupId: string, memberId: string, toGroupId: string): Promise<Member> {
    const payload = parseApiInput(moveMemberRequestSchema, { toGroupId })
    const response = await apiClient.post(
      `/care-groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}/move`,
      payload,
    )
    const data = parseApiResponse(memberSchema, response.data)
    return toMember(data)
  },
}
