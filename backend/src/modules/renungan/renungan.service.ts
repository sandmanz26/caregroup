import type { AuthUser } from '../../types/fastify.js'
import { prisma } from '../../infra/prisma.js'
import { clock } from '../../lib/clock.js'
import { BadRequestError, ConflictError, NotFoundError } from '../../lib/errors.js'
import { parseDateOnly, toDateOnly } from '../../domain/date.js'
import { clampText, LIMITS, validateText } from '../../domain/validation.js'
import { renunganRepository as repo, type RenunganWithRelations } from './renungan.repository.js'
import type {
  CreateCommentInput,
  CreateRenunganInput,
  UpdateRenunganInput,
} from './renungan.schemas.js'

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

function toCommentDto(comment: {
  id: string
  userId: string | null
  memberName: string
  text: string
  date: Date
}) {
  return {
    id: comment.id,
    userId: comment.userId,
    memberName: comment.memberName,
    text: comment.text,
    date: toDateOnly(comment.date),
  }
}

function toRenunganDto(row: RenunganWithRelations, options: { read: boolean }) {
  return {
    id: row.id,
    date: toDateOnly(row.date),
    title: row.title,
    verse: row.verse,
    verseText: row.verseText,
    image: { caption: row.imageCaption ?? 'Ilustrasi renungan', url: row.imageUrl ?? null },
    text: stringArray(row.text),
    audioLabel: row.audioLabel,
    prayerGuide: row.prayerGuide,
    likes: row.likes,
    comments: row.comments.map(toCommentDto),
    likedByMe: row.likedBy.length > 0,
    read: options.read,
  }
}

/** Owner-neutral view used by Super Admin content management. */
async function adminDetail(id: string) {
  const row = await repo.findById(prisma, id, '__none__')
  if (!row) throw new NotFoundError('Renungan tidak ditemukan.', 'RENUNGAN_NOT_FOUND')
  return toRenunganDto(row, { read: false })
}

export const renunganService = {
  async list(authUser: AuthUser) {
    const rows = await repo.findMany(prisma, authUser.id)
    const dates = rows.map((row) => row.date)
    const checkins = await repo.findCheckinsForDates(prisma, authUser.id, dates)
    const readDates = new Set(checkins.map((c) => c.date.toISOString()))
    return rows.map((row) => toRenunganDto(row, { read: readDates.has(row.date.toISOString()) }))
  },

  async detail(authUser: AuthUser, id: string) {
    const row = await repo.findById(prisma, id, authUser.id)
    if (!row) throw new NotFoundError('Renungan tidak ditemukan.', 'RENUNGAN_NOT_FOUND')
    const checkin = await repo.findCheckin(prisma, authUser.id, row.date)
    return toRenunganDto(row, { read: !!checkin })
  },

  async toggleLike(authUser: AuthUser, id: string) {
    const row = await repo.findRawById(prisma, id)
    if (!row) throw new NotFoundError('Renungan tidak ditemukan.', 'RENUNGAN_NOT_FOUND')

    return prisma.$transaction(async (tx) => {
      const existing = await repo.findLike(tx, id, authUser.id)
      if (existing) {
        await repo.deleteLike(tx, existing.id)
        const updated = await repo.adjustLikes(tx, id, -1)
        return { liked: false, likes: updated.likes }
      }
      await repo.createLike(tx, id, authUser.id)
      const updated = await repo.adjustLikes(tx, id, 1)
      return { liked: true, likes: updated.likes }
    })
  },

  async addComment(authUser: AuthUser, id: string, input: CreateCommentInput) {
    const row = await repo.findRawById(prisma, id)
    if (!row) throw new NotFoundError('Renungan tidak ditemukan.', 'RENUNGAN_NOT_FOUND')

    const textCheck = validateText(input.text, 'Komentar', LIMITS.comment, { multiline: true })
    if (!textCheck.ok) throw new BadRequestError(textCheck.error, 'VALIDATION_ERROR')

    const existing = await repo.findCommentByUser(prisma, id, authUser.id)
    if (existing) {
      throw new ConflictError('Kamu sudah memberi komentar di renungan ini.', 'COMMENT_EXISTS')
    }

    const comment = await repo.createComment(prisma, {
      renunganId: id,
      userId: authUser.id,
      memberName: authUser.name,
      text: textCheck.value,
      date: parseDateOnly(clock.today()),
    })
    return toCommentDto(comment)
  },

  /** Marks today's (latest) devotional as read. Idempotent: one check-in per user per day. */
  async checkin(authUser: AuthUser, id: string) {
    const row = await repo.findRawById(prisma, id)
    if (!row) throw new NotFoundError('Renungan tidak ditemukan.', 'RENUNGAN_NOT_FOUND')
    const latest = await repo.findLatest(prisma)
    if (!latest || latest.id !== row.id) {
      throw new BadRequestError('Hanya renungan hari ini yang dapat ditandai selesai.', 'NOT_TODAY_RENUNGAN')
    }
    const existing = await repo.findCheckin(prisma, authUser.id, row.date)
    if (existing) return { date: toDateOnly(row.date), alreadyDone: true }
    const created = await repo.createCheckin(prisma, authUser.id, row.date)
    return { date: toDateOnly(created.date), alreadyDone: false }
  },

  // ── Super Admin content management ───────────────────────────────────────

  async create(input: CreateRenunganInput) {
    const row = await repo.create(prisma, {
      date: parseDateOnly(input.date),
      title: clampText(input.title, 160),
      verse: clampText(input.verse, 64),
      verseText: clampText(input.verseText, 2000),
      imageCaption: input.imageCaption ? clampText(input.imageCaption, 255) : null,
      imageUrl: input.imageUrl ? clampText(input.imageUrl, 500) : null,
      text: input.text.map((paragraph) => clampText(paragraph, 4000, { multiline: true })),
      audioLabel: clampText(input.audioLabel, 64),
      prayerGuide: clampText(input.prayerGuide, 2000, { multiline: true }),
    })
    return adminDetail(row.id)
  },

  async update(id: string, input: UpdateRenunganInput) {
    const existing = await repo.findRawById(prisma, id)
    if (!existing) throw new NotFoundError('Renungan tidak ditemukan.', 'RENUNGAN_NOT_FOUND')
    const data: Record<string, unknown> = {}
    if (input.date !== undefined) data.date = parseDateOnly(input.date)
    if (input.title !== undefined) data.title = clampText(input.title, 160)
    if (input.verse !== undefined) data.verse = clampText(input.verse, 64)
    if (input.verseText !== undefined) data.verseText = clampText(input.verseText, 2000)
    if (input.imageCaption !== undefined) data.imageCaption = input.imageCaption ? clampText(input.imageCaption, 255) : null
    if (input.imageUrl !== undefined) data.imageUrl = input.imageUrl ? clampText(input.imageUrl, 500) : null
    if (input.text !== undefined) data.text = input.text.map((paragraph) => clampText(paragraph, 4000, { multiline: true }))
    if (input.audioLabel !== undefined) data.audioLabel = clampText(input.audioLabel, 64)
    if (input.prayerGuide !== undefined) data.prayerGuide = clampText(input.prayerGuide, 2000, { multiline: true })
    await repo.update(prisma, id, data)
    return adminDetail(id)
  },

  async remove(id: string) {
    const existing = await repo.findRawById(prisma, id)
    if (!existing) throw new NotFoundError('Renungan tidak ditemukan.', 'RENUNGAN_NOT_FOUND')
    await repo.delete(prisma, id)
    return { ok: true }
  },
}
