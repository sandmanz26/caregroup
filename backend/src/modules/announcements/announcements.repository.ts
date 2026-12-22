import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

export const announcementsRepository = {
  findMany(db: DbClient) {
    return db.announcement.findMany({ orderBy: { date: 'desc' } })
  },
  findById(db: DbClient, id: string) {
    return db.announcement.findUnique({ where: { id } })
  },
  create(db: DbClient, data: Prisma.AnnouncementUncheckedCreateInput) {
    return db.announcement.create({ data })
  },
  update(db: DbClient, id: string, data: Prisma.AnnouncementUncheckedUpdateInput) {
    return db.announcement.update({ where: { id }, data })
  },
  delete(db: DbClient, id: string) {
    return db.announcement.delete({ where: { id } })
  },
}
