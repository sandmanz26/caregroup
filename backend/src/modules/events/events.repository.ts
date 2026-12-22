import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

export const eventsRepository = {
  findMany(db: DbClient, where: Prisma.EventWhereInput) {
    return db.event.findMany({
      where,
      orderBy: [{ date: 'asc' }, { time: 'asc' }],
    })
  },

  findById(db: DbClient, id: string) {
    return db.event.findUnique({ where: { id } })
  },

  create(db: DbClient, data: Prisma.EventUncheckedCreateInput) {
    return db.event.create({ data })
  },

  update(db: DbClient, id: string, data: Prisma.EventUncheckedUpdateInput) {
    return db.event.update({ where: { id }, data })
  },

  delete(db: DbClient, id: string) {
    return db.event.delete({ where: { id } })
  },
}
