import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

export const prayersRepository = {
  findMany(db: DbClient, userId: string) {
    return db.prayer.findMany({
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      include: { prayedBy: { where: { userId }, select: { id: true } } },
    })
  },

  findById(db: DbClient, id: string) {
    return db.prayer.findUnique({ where: { id } })
  },

  create(db: DbClient, data: Prisma.PrayerUncheckedCreateInput) {
    return db.prayer.create({ data })
  },

  findPrayed(db: DbClient, prayerId: string, userId: string) {
    return db.prayerPrayed.findUnique({ where: { prayerId_userId: { prayerId, userId } } })
  },

  createPrayed(db: DbClient, prayerId: string, userId: string) {
    return db.prayerPrayed.create({ data: { prayerId, userId } })
  },

  incrementPrayedCount(db: DbClient, prayerId: string) {
    return db.prayer.update({
      where: { id: prayerId },
      data: { prayedCount: { increment: 1 } },
      select: { prayedCount: true },
    })
  },

  delete(db: DbClient, id: string) {
    return db.prayer.delete({ where: { id } })
  },
}
