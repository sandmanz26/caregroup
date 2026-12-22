import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

export const materiRepository = {
  findMany(db: DbClient) {
    return db.materi.findMany({ orderBy: { createdAt: 'desc' } })
  },
  findById(db: DbClient, id: string) {
    return db.materi.findUnique({ where: { id } })
  },
  create(db: DbClient, data: Prisma.MateriUncheckedCreateInput) {
    return db.materi.create({ data })
  },
  update(db: DbClient, id: string, data: Prisma.MateriUncheckedUpdateInput) {
    return db.materi.update({ where: { id }, data })
  },
  delete(db: DbClient, id: string) {
    return db.materi.delete({ where: { id } })
  },
}
