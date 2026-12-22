import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

export const meRepository = {
  findMemberById(db: DbClient, memberId: string) {
    return db.member.findUnique({ where: { id: memberId } })
  },

  findCareGroupMeetings(db: DbClient, careGroupId: string) {
    return db.careGroup.findUnique({
      where: { id: careGroupId },
      select: {
        id: true,
        meetings: {
          orderBy: { date: 'desc' },
          include: { attendances: true },
        },
      },
    })
  },

  findReadingDates(db: DbClient, userId: string) {
    return db.bibleReadingCheckin.findMany({
      where: { userId },
      select: { date: true },
      orderBy: { date: 'desc' },
    })
  },

  findInvitationDates(db: DbClient, memberId: string) {
    return db.invitation.findMany({
      where: { memberId },
      select: { date: true },
      orderBy: { date: 'desc' },
    })
  },

  findGrowthDates(db: DbClient, userId: string) {
    return db.growthDate.findMany({ where: { userId } })
  },

  upsertGrowthDate(db: DbClient, userId: string, milestoneId: string, date: Date | null) {
    return db.growthDate.upsert({
      where: { userId_milestoneId: { userId, milestoneId } },
      create: { userId, milestoneId, date },
      update: { date },
    })
  },

  findOtherTrainings(db: DbClient, userId: string) {
    return db.otherTraining.findMany({
      where: { userId },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    })
  },

  findOtherTraining(db: DbClient, id: string, userId: string) {
    return db.otherTraining.findFirst({ where: { id, userId } })
  },

  createOtherTraining(db: DbClient, data: Prisma.OtherTrainingUncheckedCreateInput) {
    return db.otherTraining.create({ data })
  },

  deleteOtherTraining(db: DbClient, id: string) {
    return db.otherTraining.delete({ where: { id } })
  },

  findInvitations(db: DbClient, memberId: string) {
    return db.invitation.findMany({
      where: { memberId },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    })
  },

  createInvitation(db: DbClient, data: Prisma.InvitationUncheckedCreateInput) {
    return db.invitation.create({ data })
  },
}
