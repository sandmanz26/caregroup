import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

function relationInclude(userId: string) {
  return {
    comments: { orderBy: { createdAt: 'asc' as const } },
    likedBy: { where: { userId }, select: { id: true } },
  } satisfies Prisma.RenunganInclude
}

export type RenunganWithRelations = Prisma.RenunganGetPayload<{
  include: { comments: true; likedBy: { select: { id: true } } }
}>

export const renunganRepository = {
  findMany(db: DbClient, userId: string) {
    return db.renungan.findMany({
      include: relationInclude(userId),
      orderBy: { date: 'desc' },
    })
  },

  findById(db: DbClient, id: string, userId: string) {
    return db.renungan.findUnique({ where: { id }, include: relationInclude(userId) })
  },

  findRawById(db: DbClient, id: string) {
    return db.renungan.findUnique({ where: { id } })
  },

  findLatest(db: DbClient) {
    return db.renungan.findFirst({ orderBy: { date: 'desc' } })
  },

  findLike(db: DbClient, renunganId: string, userId: string) {
    return db.renunganLike.findUnique({ where: { renunganId_userId: { renunganId, userId } } })
  },

  createLike(db: DbClient, renunganId: string, userId: string) {
    return db.renunganLike.create({ data: { renunganId, userId } })
  },

  deleteLike(db: DbClient, id: string) {
    return db.renunganLike.delete({ where: { id } })
  },

  adjustLikes(db: DbClient, renunganId: string, delta: number) {
    return db.renungan.update({
      where: { id: renunganId },
      data: { likes: { increment: delta } },
      select: { likes: true },
    })
  },

  findCommentByUser(db: DbClient, renunganId: string, userId: string) {
    return db.renunganComment.findUnique({ where: { renunganId_userId: { renunganId, userId } } })
  },

  createComment(db: DbClient, data: { renunganId: string; userId: string; memberName: string; text: string; date: Date }) {
    return db.renunganComment.create({ data })
  },

  findCheckin(db: DbClient, userId: string, date: Date) {
    return db.bibleReadingCheckin.findUnique({ where: { userId_date: { userId, date } } })
  },

  findCheckinsForDates(db: DbClient, userId: string, dates: Date[]) {
    if (dates.length === 0) return Promise.resolve([])
    return db.bibleReadingCheckin.findMany({ where: { userId, date: { in: dates } }, select: { date: true } })
  },

  createCheckin(db: DbClient, userId: string, date: Date) {
    return db.bibleReadingCheckin.create({ data: { userId, date } })
  },

  create(db: DbClient, data: Prisma.RenunganUncheckedCreateInput) {
    return db.renungan.create({ data })
  },

  update(db: DbClient, id: string, data: Prisma.RenunganUncheckedUpdateInput) {
    return db.renungan.update({ where: { id }, data })
  },

  delete(db: DbClient, id: string) {
    return db.renungan.delete({ where: { id } })
  },
}
