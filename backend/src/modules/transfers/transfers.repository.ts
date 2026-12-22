import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

export const transferInclude = {
  member: { select: { id: true, name: true } },
  fromGroup: { select: { id: true, name: true } },
  toGroup: { select: { id: true, name: true } },
  requestedBy: { select: { id: true, name: true } },
} satisfies Prisma.TransferRequestInclude

export type TransferRequestWithRelations = Prisma.TransferRequestGetPayload<{ include: typeof transferInclude }>

export const transfersRepository = {
  findGroup(db: DbClient, id: string) {
    return db.careGroup.findUnique({ where: { id }, select: { id: true, name: true } })
  },

  findMemberInGroup(db: DbClient, groupId: string, memberId: string) {
    return db.member.findFirst({ where: { id: memberId, careGroupId: groupId }, select: { id: true, name: true, role: true } })
  },

  findPendingForMember(db: DbClient, memberId: string) {
    return db.transferRequest.findFirst({ where: { memberId, status: 'menunggu' } })
  },

  create(db: DbClient, data: Prisma.TransferRequestUncheckedCreateInput) {
    return db.transferRequest.create({ data, include: transferInclude })
  },

  findMany(db: DbClient, where: Prisma.TransferRequestWhereInput) {
    return db.transferRequest.findMany({
      where,
      include: transferInclude,
      orderBy: { createdAt: 'desc' },
    })
  },

  findById(db: DbClient, id: string) {
    return db.transferRequest.findUnique({ where: { id }, include: transferInclude })
  },

  updateStatus(db: DbClient, id: string, status: 'menunggu' | 'dipindahkan' | 'ditolak') {
    return db.transferRequest.update({
      where: { id },
      data: { status },
      include: transferInclude,
    })
  },
}
