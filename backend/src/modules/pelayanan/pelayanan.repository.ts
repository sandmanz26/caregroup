import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

const checkinInclude = {
  member: { select: { id: true, name: true } },
  user: { select: { id: true, name: true } },
  careGroup: { select: { id: true, name: true } },
} satisfies Prisma.PelayananCheckinInclude

export type PelayananCheckinWithRelations = Prisma.PelayananCheckinGetPayload<{
  include: typeof checkinInclude
}>

export const pelayananRepository = {
  create(db: DbClient, data: Prisma.PelayananCheckinUncheckedCreateInput) {
    return db.pelayananCheckin.create({ data, include: checkinInclude })
  },

  findMine(db: DbClient, userId: string, memberId: string | null) {
    return db.pelayananCheckin.findMany({
      where: {
        OR: [{ userId }, ...(memberId ? [{ memberId }] : [])],
      },
      include: checkinInclude,
      orderBy: { date: 'desc' },
    })
  },

  findMany(db: DbClient, where: Prisma.PelayananCheckinWhereInput, skip: number, take: number) {
    return Promise.all([
      db.pelayananCheckin.findMany({
        where,
        include: checkinInclude,
        orderBy: { date: 'desc' },
        skip,
        take,
      }),
      db.pelayananCheckin.count({ where }),
    ])
  },

  findForRecap(db: DbClient, careGroupId?: string) {
    return db.pelayananCheckin.findMany({
      where: careGroupId ? { careGroupId } : {},
      include: checkinInclude,
      orderBy: { date: 'desc' },
    })
  },

  findCareGroup(db: DbClient, id: string) {
    return db.careGroup.findUnique({ where: { id }, select: { id: true, name: true } })
  },
}
