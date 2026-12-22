import type { Prisma, Role } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

const summaryInclude = {
  leader: { select: { id: true, name: true } },
  coach: { select: { id: true, name: true } },
  _count: { select: { members: true } },
} satisfies Prisma.CareGroupInclude

const detailInclude = {
  leader: { select: { id: true, name: true } },
  coach: { select: { id: true, name: true } },
  members: { orderBy: { name: 'asc' as const } },
  meetings: {
    orderBy: { date: 'desc' as const },
    include: { attendances: true },
  },
  activityPhotos: { orderBy: { date: 'desc' as const } },
} satisfies Prisma.CareGroupInclude

function accessibleWhere(user: { role: Role; id: string; careGroupId: string | null }): Prisma.CareGroupWhereInput {
  if (user.role === 'super_admin') return {}
  if (user.role === 'coach') return { coachId: user.id }
  return { id: user.careGroupId ?? '__none__' }
}

export const careGroupsRepository = {
  findDirectory(db: DbClient) {
    return db.careGroup.findMany({
      include: summaryInclude,
      orderBy: { code: 'asc' },
    })
  },

  findAccessible(db: DbClient, user: { role: Role; id: string; careGroupId: string | null }) {
    return db.careGroup.findMany({
      where: accessibleWhere(user),
      include: summaryInclude,
      orderBy: { code: 'asc' },
    })
  },

  findAllWithSummary(db: DbClient) {
    return db.careGroup.findMany({ include: summaryInclude, orderBy: { code: 'asc' } })
  },

  findSummaryById(db: DbClient, id: string) {
    return db.careGroup.findUnique({ where: { id }, include: summaryInclude })
  },

  findDetailById(db: DbClient, id: string) {
    return db.careGroup.findUnique({ where: { id }, include: detailInclude })
  },

  findManyDetails(db: DbClient, where: Prisma.CareGroupWhereInput) {
    return db.careGroup.findMany({ where, include: detailInclude, orderBy: { code: 'asc' } })
  },

  findCodePrefixes(db: DbClient, prefix: string, excludeId?: string) {
    return db.careGroup.findMany({
      where: {
        code: { startsWith: prefix },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { code: true },
    })
  },

  createCareGroup(db: DbClient, data: Prisma.CareGroupUncheckedCreateInput) {
    return db.careGroup.create({ data })
  },

  updateCareGroup(db: DbClient, id: string, data: Prisma.CareGroupUncheckedUpdateInput) {
    return db.careGroup.update({ where: { id }, data, include: detailInclude })
  },

  deleteCareGroup(db: DbClient, id: string) {
    return db.careGroup.delete({ where: { id } })
  },

  findMemberById(db: DbClient, id: string) {
    return db.member.findUnique({ where: { id } })
  },

  findMemberInGroup(db: DbClient, groupId: string, memberId: string) {
    return db.member.findFirst({ where: { id: memberId, careGroupId: groupId } })
  },

  createMember(db: DbClient, data: Prisma.MemberUncheckedCreateInput) {
    return db.member.create({ data })
  },

  updateMember(db: DbClient, id: string, data: Prisma.MemberUncheckedUpdateInput) {
    return db.member.update({ where: { id }, data })
  },

  updateMembersRole(db: DbClient, groupId: string, data: { fromRole: string; toRole: string; exceptMemberId?: string }) {
    return db.member.updateMany({
      where: {
        careGroupId: groupId,
        role: data.fromRole,
        ...(data.exceptMemberId ? { id: { not: data.exceptMemberId } } : {}),
      },
      data: { role: data.toRole },
    })
  },

  updateUsersNameByMemberId(db: DbClient, memberId: string, name: string, initials: string) {
    return db.user.updateMany({ where: { memberId }, data: { name, initials } })
  },

  findAttendanceDatesForMember(db: DbClient, groupId: string, memberId: string) {
    return db.meeting.findMany({
      where: { careGroupId: groupId, attendances: { some: { memberId, present: true } } },
      select: { date: true },
    })
  },

  findUserByMemberId(db: DbClient, memberId: string) {
    return db.user.findFirst({ where: { memberId } })
  },

  findUserByPhone(db: DbClient, phone: string) {
    return db.user.findUnique({ where: { phone } })
  },

  findUserById(db: DbClient, id: string) {
    return db.user.findUnique({ where: { id } })
  },

  createUser(db: DbClient, data: Prisma.UserUncheckedCreateInput) {
    return db.user.create({ data })
  },

  updateUser(db: DbClient, id: string, data: Prisma.UserUncheckedUpdateInput) {
    return db.user.update({ where: { id }, data })
  },

  findMeetingById(db: DbClient, meetingId: string) {
    return db.meeting.findUnique({
      where: { id: meetingId },
      include: { attendances: true, event: true },
    })
  },

  createMeeting(db: DbClient, data: Prisma.MeetingUncheckedCreateInput) {
    return db.meeting.create({ data, include: { attendances: true } })
  },

  updateMeeting(db: DbClient, id: string, data: Prisma.MeetingUncheckedUpdateInput) {
    return db.meeting.update({ where: { id }, data, include: { attendances: true } })
  },

  createEvent(db: DbClient, data: Prisma.EventUncheckedCreateInput) {
    return db.event.create({ data })
  },

  updateEvent(db: DbClient, id: string, data: Prisma.EventUncheckedUpdateInput) {
    return db.event.update({ where: { id }, data })
  },

  upsertAttendance(
    db: DbClient,
    meetingId: string,
    memberId: string,
    data: { present?: boolean; note?: string | null },
  ) {
    return db.attendance.upsert({
      where: { meetingId_memberId: { meetingId, memberId } },
      create: { meetingId, memberId, present: data.present ?? false, note: data.note ?? null },
      update: {
        ...(data.present !== undefined ? { present: data.present } : {}),
        ...(data.note !== undefined ? { note: data.note } : {}),
      },
    })
  },

  createActivityPhoto(db: DbClient, data: Prisma.ActivityPhotoUncheckedCreateInput) {
    return db.activityPhoto.create({ data })
  },

  findUsersByMemberIds(db: DbClient, memberIds: string[]) {
    return db.user.findMany({
      where: { memberId: { in: memberIds } },
      select: { id: true, memberId: true },
    })
  },

  findReadingCheckinsForUsers(db: DbClient, userIds: string[]) {
    return db.bibleReadingCheckin.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, date: true },
    })
  },

  findInvitationsForMembers(db: DbClient, memberIds: string[]) {
    return db.invitation.findMany({
      where: { memberId: { in: memberIds } },
      select: { memberId: true, date: true },
    })
  },
}
