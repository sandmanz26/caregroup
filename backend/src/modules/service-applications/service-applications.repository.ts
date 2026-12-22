import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

const applicationInclude = {
  careGroup: { select: { id: true, name: true } },
} satisfies Prisma.ServiceApplicationInclude

export type ServiceApplicationWithRelations = Prisma.ServiceApplicationGetPayload<{
  include: typeof applicationInclude
}>

export const serviceApplicationsRepository = {
  create(db: DbClient, data: Prisma.ServiceApplicationUncheckedCreateInput) {
    return db.serviceApplication.create({ data, include: applicationInclude })
  },

  findMany(db: DbClient, where: Prisma.ServiceApplicationWhereInput, skip: number, take: number) {
    return Promise.all([
      db.serviceApplication.findMany({
        where,
        include: applicationInclude,
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        skip,
        take,
      }),
      db.serviceApplication.count({ where }),
    ])
  },

  findById(db: DbClient, id: string) {
    return db.serviceApplication.findUnique({ where: { id }, include: applicationInclude })
  },

  updateReviewed(
    db: DbClient,
    id: string,
    data: { reviewed: boolean; reviewedAt: Date | null; reviewedById: string | null },
  ) {
    return db.serviceApplication.update({ where: { id }, data, include: applicationInclude })
  },

  findCareGroup(db: DbClient, id: string) {
    return db.careGroup.findUnique({ where: { id }, select: { id: true, name: true } })
  },
}
