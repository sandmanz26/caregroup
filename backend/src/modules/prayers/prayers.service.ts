import type { AuthUser } from '../../types/fastify.js'
import { prisma } from '../../infra/prisma.js'
import { clock } from '../../lib/clock.js'
import { BadRequestError, ForbiddenError, NotFoundError } from '../../lib/errors.js'
import { parseDateOnly, toDateOnly } from '../../domain/date.js'
import { clampText, LIMITS, validateText } from '../../domain/validation.js'
import { prayersRepository as repo } from './prayers.repository.js'
import type { CreatePrayerInput } from './prayers.schemas.js'

function authorLabel(resolved: { isAnonymous: boolean; name: string }): string {
  return resolved.isAnonymous ? 'Anonim' : resolved.name || 'Anonim'
}

function toPrayerDto(
  row: {
    id: string
    name: string
    text: string
    category: string
    prayedCount: number
    date: Date
    careGroupId: string | null
    isAnonymous: boolean
  },
  prayedByMe: boolean,
) {
  return {
    id: row.id,
    name: authorLabel(row),
    text: row.text,
    category: row.category,
    prayedCount: row.prayedCount,
    date: toDateOnly(row.date),
    careGroupId: row.careGroupId,
    isAnonymous: row.isAnonymous,
    prayedByMe,
  }
}

export const prayersService = {
  async list(authUser: AuthUser) {
    const rows = await repo.findMany(prisma, authUser.id)
    return rows.map((row) => toPrayerDto(row, row.prayedBy.length > 0))
  },

  async create(authUser: AuthUser, input: CreatePrayerInput) {
    const textCheck = validateText(input.text, 'Isi pokok doa', LIMITS.prayer, { multiline: true })
    if (!textCheck.ok) throw new BadRequestError(textCheck.error, 'VALIDATION_ERROR')

    const isAnonymous = input.isAnonymous !== false
    const name = isAnonymous ? 'Anonim' : clampText(input.name, LIMITS.name) || authUser.name || 'Anonim'
    const row = await repo.create(prisma, {
      // Anonymous requests never store the author, matching the client privacy contract.
      authorId: isAnonymous ? null : authUser.id,
      name,
      text: textCheck.value,
      category: input.category,
      prayedCount: 0,
      date: parseDateOnly(clock.today()),
      careGroupId: authUser.careGroupId ?? null,
      isAnonymous,
    })
    return toPrayerDto(row, false)
  },

  /** Idempotent per account: each viewer can mark a request "Doakan" once. */
  async pray(authUser: AuthUser, id: string) {
    const prayer = await repo.findById(prisma, id)
    if (!prayer) throw new NotFoundError('Pokok doa tidak ditemukan.', 'PRAYER_NOT_FOUND')

    return prisma.$transaction(async (tx) => {
      const existing = await repo.findPrayed(tx, id, authUser.id)
      if (existing) return { prayed: true, prayedCount: prayer.prayedCount }
      await repo.createPrayed(tx, id, authUser.id)
      const updated = await repo.incrementPrayedCount(tx, id)
      return { prayed: true, prayedCount: updated.prayedCount }
    })
  },

  async remove(authUser: AuthUser, id: string) {
    const prayer = await repo.findById(prisma, id)
    if (!prayer) throw new NotFoundError('Pokok doa tidak ditemukan.', 'PRAYER_NOT_FOUND')
    if (authUser.role !== 'super_admin' && prayer.authorId !== authUser.id) {
      throw new ForbiddenError('Kamu hanya dapat menghapus pokok doa milikmu sendiri.', 'FORBIDDEN')
    }
    await repo.delete(prisma, id)
    return { ok: true }
  },
}
