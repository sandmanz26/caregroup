import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { queryKeys } from '@/application/queryKeys'
import { useOfflineMutation } from '@/application/sync/offlineMutation'
import type { AttendanceInput, AddMemberInput, CreateCareGroupInput, MeetingInput } from '@/domain/repositories/CareGroupRepository'
import type { CareGroupDetail } from '@/domain/entities/careGroup'
import type { Member } from '@/domain/types'

function useInvalidateGroup() {
  const queryClient = useQueryClient()
  return (groupId?: string) => {
    if (groupId) void queryClient.invalidateQueries({ queryKey: queryKeys.careGroup.detail(groupId) })
    void queryClient.invalidateQueries({ queryKey: queryKeys.careGroup.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.me.all })
  }
}

function updateGroupDetail(
  queryClient: QueryClient,
  groupId: string,
  update: (detail: CareGroupDetail) => CareGroupDetail,
) {
  const current = queryClient.getQueryData<CareGroupDetail>(queryKeys.careGroup.detail(groupId))
  if (current) queryClient.setQueryData(queryKeys.careGroup.detail(groupId), update(current))
  const details = queryClient.getQueryData<CareGroupDetail[]>(queryKeys.careGroup.details())
  if (details) {
    queryClient.setQueryData(
      queryKeys.careGroup.details(),
      details.map((detail) => (detail.id === groupId ? update(detail) : detail)),
    )
  }
}

function tempId(prefix: string): string {
  return `temp-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
}

export function useUpdateAttendanceMutation() {
  const { careGroupRepository } = useAppServices()
  const invalidate = useInvalidateGroup()
  return useOfflineMutation({
    mutationFn: (vars: { groupId: string; meetingId: string; memberId: string; input: AttendanceInput }) =>
      careGroupRepository.updateAttendance(vars.groupId, vars.meetingId, vars.memberId, vars.input),
    toSyncEntry: (vars) =>
      vars.input.present !== undefined
        ? { action: 'toggleAttendance', args: [vars.groupId, vars.meetingId, vars.memberId] }
        : { action: 'setAttendanceNote', args: [vars.groupId, vars.meetingId, vars.memberId, vars.input.note ?? null] },
    optimistic: (vars, queryClient) =>
      updateGroupDetail(queryClient, vars.groupId, (detail) => ({
        ...detail,
        meetings: detail.meetings.map((meeting) => {
          if (meeting.id !== vars.meetingId) return meeting
          return {
            ...meeting,
            ...(vars.input.present !== undefined
              ? { attendance: { ...meeting.attendance, [vars.memberId]: vars.input.present } }
              : {}),
            ...(vars.input.note !== undefined
              ? { attendanceNotes: { ...meeting.attendanceNotes, [vars.memberId]: vars.input.note ?? '' } }
              : {}),
          }
        }),
      })),
    onSuccess: (_data, vars) => invalidate(vars.groupId),
  })
}

export function useAddMeetingMutation() {
  const { careGroupRepository } = useAppServices()
  const queryClient = useQueryClient()
  const invalidate = useInvalidateGroup()
  return useOfflineMutation({
    mutationFn: (vars: { groupId: string; input: MeetingInput }) =>
      careGroupRepository.addMeeting(vars.groupId, vars.input),
    toSyncEntry: (vars) => ({
      action: 'addMeetingToGroup',
      args: [
        vars.groupId,
        {
          date: vars.input.date,
          topic: vars.input.topic,
          ...(vars.input.description !== undefined ? { description: vars.input.description } : {}),
        },
      ],
    }),
    optimistic: (vars, qc) =>
      updateGroupDetail(qc, vars.groupId, (detail) => ({
        ...detail,
        meetings: [
          ...detail.meetings,
          {
            id: tempId('meeting'),
            date: vars.input.date,
            topic: vars.input.topic,
            description: vars.input.description ?? '',
            attendance: {},
            attendanceNotes: {},
            locked: false,
          },
        ],
      })),
    onSuccess: (_data, vars) => {
      invalidate(vars.groupId)
      void queryClient.invalidateQueries({ queryKey: queryKeys.event.all })
    },
  })
}

export function useUpdateMeetingMutation() {
  const { careGroupRepository } = useAppServices()
  const queryClient = useQueryClient()
  const invalidate = useInvalidateGroup()
  return useOfflineMutation({
    mutationFn: (vars: { groupId: string; meetingId: string; input: MeetingInput }) =>
      careGroupRepository.updateMeeting(vars.groupId, vars.meetingId, vars.input),
    toSyncEntry: (vars) => ({
      action: 'updateMeeting',
      args: [
        vars.groupId,
        vars.meetingId,
        {
          date: vars.input.date,
          topic: vars.input.topic,
          ...(vars.input.description !== undefined ? { description: vars.input.description } : {}),
        },
      ],
    }),
    optimistic: (vars, qc) =>
      updateGroupDetail(qc, vars.groupId, (detail) => ({
        ...detail,
        meetings: detail.meetings.map((meeting) =>
          meeting.id === vars.meetingId
            ? {
                ...meeting,
                date: vars.input.date,
                topic: vars.input.topic,
                description: vars.input.description ?? '',
              }
            : meeting,
        ),
      })),
    onSuccess: (_data, vars) => {
      invalidate(vars.groupId)
      void queryClient.invalidateQueries({ queryKey: queryKeys.event.all })
    },
  })
}

export function useSetCgDescriptionMutation() {
  const { careGroupRepository } = useAppServices()
  const queryClient = useQueryClient()
  const invalidate = useInvalidateGroup()
  return useOfflineMutation({
    mutationFn: (vars: { groupId: string; description: string }) =>
      careGroupRepository.setDescription(vars.groupId, vars.description),
    toSyncEntry: (vars) => ({ action: 'setCgDescription', args: [vars.groupId, vars.description] }),
    optimistic: (vars, qc) =>
      updateGroupDetail(qc, vars.groupId, (detail) => ({ ...detail, description: vars.description })),
    onSuccess: (detail, vars) => {
      if (detail) queryClient.setQueryData(queryKeys.careGroup.detail(vars.groupId), detail)
      invalidate(vars.groupId)
    },
  })
}

export function useSetJobdeskMutation() {
  const { careGroupRepository } = useAppServices()
  const invalidate = useInvalidateGroup()
  return useOfflineMutation({
    mutationFn: (vars: { groupId: string; items: string[] }) =>
      careGroupRepository.setJobdesk(vars.groupId, vars.items),
    toSyncEntry: (vars) => ({
      action: 'setPengurusJobdesk',
      args: [vars.groupId, vars.items.join('\n')],
    }),
    optimistic: (vars, qc) =>
      updateGroupDetail(qc, vars.groupId, (detail) => ({ ...detail, pengurusJobdesk: vars.items })),
    onSuccess: (_data, vars) => invalidate(vars.groupId),
  })
}

export function useAddMemberMutation() {
  const { careGroupRepository } = useAppServices()
  const invalidate = useInvalidateGroup()
  return useOfflineMutation({
    mutationFn: (vars: { groupId: string; input: AddMemberInput }) =>
      careGroupRepository.addMember(vars.groupId, vars.input),
    toSyncEntry: (vars) => ({ action: 'addMemberToGroup', args: [vars.groupId, vars.input] }),
    optimistic: (vars, qc) => {
      const member: Member = {
        id: tempId('member'),
        name: vars.input.name,
        initials: initialsOf(vars.input.name),
        role: 'Anggota Baru',
        ...(vars.input.phone ? { phone: vars.input.phone } : {}),
        ...(vars.input.address ? { address: vars.input.address } : {}),
        ...(vars.input.university ? { university: vars.input.university } : {}),
        birthDate: vars.input.birthDate ?? null,
      }
      updateGroupDetail(qc, vars.groupId, (detail) => ({
        ...detail,
        members: [...detail.members, member],
      }))
    },
    onSuccess: (_data, vars) => invalidate(vars.groupId),
  })
}

export function usePromoteMemberMutation() {
  const { careGroupRepository } = useAppServices()
  const invalidate = useInvalidateGroup()
  // Online-only: returns a one-time temporary password and is rejected by /sync/push by design.
  return useMutation({
    mutationFn: (vars: { groupId: string; memberId: string }) =>
      careGroupRepository.promoteMember(vars.groupId, vars.memberId),
    onSuccess: (_data, vars) => invalidate(vars.groupId),
  })
}

export function useCreateCareGroupMutation() {
  const { careGroupRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (input: CreateCareGroupInput) => careGroupRepository.createCareGroup(input),
    toSyncEntry: (input) => ({ action: 'addCareGroup', args: [input] }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.careGroup.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.user.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.meta.all })
    },
  })
}

export function useAssignLeaderMutation() {
  const { careGroupRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (vars: { groupId: string; memberId: string }) =>
      careGroupRepository.assignLeader(vars.groupId, vars.memberId),
    toSyncEntry: (vars) => ({ action: 'setCareGroupLeader', args: [vars.groupId, vars.memberId] }),
    optimistic: (vars, qc) =>
      updateGroupDetail(qc, vars.groupId, (detail) => {
        const newLeader = detail.members.find((member) => member.id === vars.memberId)
        return {
          ...detail,
          leaderId: vars.memberId,
          leaderName: newLeader?.name ?? detail.leaderName,
          members: detail.members.map((member) => {
            if (member.id === vars.memberId) return { ...member, role: 'Leader' as const }
            if (member.role === 'Leader') return { ...member, role: 'Anggota' as const }
            return member
          }),
        }
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.careGroup.all })
    },
  })
}

export function useAssignCoachMutation() {
  const { careGroupRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (vars: { groupId: string; coachId: string | null }) =>
      careGroupRepository.assignCoach(vars.groupId, vars.coachId),
    toSyncEntry: (vars) => ({ action: 'setCareGroupCoach', args: [vars.groupId, vars.coachId] }),
    optimistic: (vars, qc) => {
      const users = qc.getQueryData<{ id: string; name: string }[]>(queryKeys.user.list())
      const coachName = vars.coachId ? users?.find((u) => u.id === vars.coachId)?.name : undefined
      updateGroupDetail(qc, vars.groupId, (detail) => ({
        ...detail,
        coachId: vars.coachId,
        coachName: vars.coachId ? (coachName ?? detail.coachName) : 'Belum ditentukan',
      }))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.careGroup.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.user.all })
    },
  })
}

export function useMoveMemberMutation() {
  const { careGroupRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (vars: { groupId: string; memberId: string; toGroupId: string }) =>
      careGroupRepository.moveMember(vars.groupId, vars.memberId, vars.toGroupId),
    toSyncEntry: (vars) => ({
      action: 'moveMember',
      args: [vars.memberId, vars.groupId, vars.toGroupId],
    }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.careGroup.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.all })
    },
  })
}
