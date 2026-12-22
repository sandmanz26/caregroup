import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

export const usersRepository = {
  findById(db: DbClient, id: string) {
    return db.user.findUnique({ where: { id }, include: { member: true } })
  },

  findByPhone(db: DbClient, phone: string) {
    return db.user.findUnique({ where: { phone } })
  },

  findCareGroup(db: DbClient, id: string) {
    return db.careGroup.findUnique({ where: { id }, select: { id: true, name: true } })
  },

  findMemberById(db: DbClient, id: string) {
    return db.member.findUnique({ where: { id } })
  },

  listUsers(db: DbClient, where: Prisma.UserWhereInput, skip: number, take: number) {
    return Promise.all([
      db.user.findMany({
        where,
        skip,
        take,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          username: true,
          role: true,
          name: true,
          initials: true,
          phone: true,
          journeyStageId: true,
          careGroupId: true,
          memberId: true,
          isActive: true,
          createdAt: true,
        },
      }),
      db.user.count({ where }),
    ])
  },

  createUser(db: DbClient, data: Prisma.UserUncheckedCreateInput) {
    return db.user.create({ data })
  },

  updateUser(db: DbClient, id: string, data: Prisma.UserUncheckedUpdateInput) {
    return db.user.update({ where: { id }, data, include: { member: true } })
  },

  createMember(db: DbClient, data: Prisma.MemberUncheckedCreateInput) {
    return db.member.create({ data })
  },

  updateMember(db: DbClient, id: string, data: Prisma.MemberUncheckedUpdateInput) {
    return db.member.update({ where: { id }, data })
  },

  findPendingByPhone(db: DbClient, phone: string) {
    return db.pendingRegistration.findUnique({ where: { phone } })
  },

  findPendingById(db: DbClient, id: string) {
    return db.pendingRegistration.findUnique({ where: { id } })
  },

  listPending(db: DbClient) {
    return db.pendingRegistration.findMany({ orderBy: { createdAt: 'asc' } })
  },

  deletePending(db: DbClient, id: string) {
    return db.pendingRegistration.delete({ where: { id } })
  },
}
