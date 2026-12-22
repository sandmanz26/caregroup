import type { Prisma } from '@prisma/client'
import type { AuthUser } from '../../types/fastify.js'
import { prisma } from '../../infra/prisma.js'
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../lib/errors.js'
import { parseDateOnly, toDateOnly } from '../../domain/date.js'
import { EVENT_CATEGORIES } from '../../domain/reference-data.js'
import { clampText, LIMITS } from '../../domain/validation.js'
import { eventsRepository as repo } from './events.repository.js'
import type { CreateEventInput, ListEventsQuery, UpdateEventInput } from './events.schemas.js'

function toEventDto(event: {
  id: string
  date: Date
  time: string
  title: string
  category: string
  location: string
  note: string | null
  milestoneId: string | null
  meetingId: string | null
  createdById: string | null
}) {
  return {
    id: event.id,
    date: toDateOnly(event.date),
    time: event.time,
    title: event.title,
    category: event.category,
    location: event.location,
    note: event.note ?? '',
    milestoneId: event.milestoneId,
    meetingId: event.meetingId,
    createdById: event.createdById,
  }
}

/** Leaders may only create "Acara Khusus"; Coaches only "Coaching"; Super Admin any category. */
function assertCategoryAllowed(role: string, category: string): void {
  if (role === 'admin' && category !== 'Acara Khusus') {
    throw new ForbiddenError('Ketua Komsel hanya dapat membuat jadwal kategori "Acara Khusus". Untuk pertemuan rutin gunakan jadwal komsel.', 'EVENT_CATEGORY_FORBIDDEN')
  }
  if (role === 'coach' && category !== 'Coaching') {
    throw new ForbiddenError('Coach hanya dapat membuat jadwal pembinaan dengan kategori "Coaching".', 'EVENT_CATEGORY_FORBIDDEN')
  }
  if (!(EVENT_CATEGORIES as readonly string[]).includes(category)) {
    throw new BadRequestError('Kategori event tidak dikenal.', 'VALIDATION_ERROR')
  }
}

export const eventsService = {
  async list(query: ListEventsQuery) {
    const where: Prisma.EventWhereInput = {}
    if (query.category) where.category = query.category
    if (query.from || query.to) {
      where.date = {
        ...(query.from ? { gte: parseDateOnly(query.from) } : {}),
        ...(query.to ? { lte: parseDateOnly(query.to) } : {}),
      }
    }
    const events = await repo.findMany(prisma, where)
    return events.map(toEventDto)
  },

  async create(authUser: AuthUser, input: CreateEventInput) {
    assertCategoryAllowed(authUser.role, input.category)
    const title = clampText(input.title, LIMITS.title)
    if (!title) throw new BadRequestError('Judul wajib diisi.', 'VALIDATION_ERROR')
    const created = await repo.create(prisma, {
      date: parseDateOnly(input.date),
      time: clampText(input.time, 20),
      title,
      category: input.category,
      location: clampText(input.location, LIMITS.location),
      note: input.note ? clampText(input.note, LIMITS.shortText) : null,
      createdById: authUser.id,
    })
    return toEventDto(created)
  },

  async update(authUser: AuthUser, id: string, input: UpdateEventInput) {
    const current = await repo.findById(prisma, id)
    if (!current) throw new NotFoundError('Event tidak ditemukan.', 'EVENT_NOT_FOUND')
    if (authUser.role !== 'super_admin' && current.createdById !== authUser.id) {
      throw new ForbiddenError('Kamu hanya dapat mengubah event yang kamu buat sendiri.', 'FORBIDDEN')
    }
    if (current.meetingId) {
      throw new ConflictError(
        'Event pertemuan komsel dikelola melalui jadwal komsel (edit pertemuan).',
        'LINKED_EVENT',
      )
    }

    const nextCategory = input.category ?? current.category
    assertCategoryAllowed(authUser.role, nextCategory)

    const data: Prisma.EventUncheckedUpdateInput = {}
    if (input.title !== undefined) data.title = clampText(input.title, LIMITS.title)
    if (input.date !== undefined) data.date = parseDateOnly(input.date)
    if (input.time !== undefined) data.time = clampText(input.time, 20)
    if (input.category !== undefined) data.category = input.category
    if (input.location !== undefined) data.location = clampText(input.location, LIMITS.location)
    if (input.note !== undefined) data.note = input.note === null ? null : clampText(input.note, LIMITS.shortText)
    const updated = await repo.update(prisma, id, data)
    return toEventDto(updated)
  },

  async remove(authUser: AuthUser, id: string) {
    const current = await repo.findById(prisma, id)
    if (!current) throw new NotFoundError('Event tidak ditemukan.', 'EVENT_NOT_FOUND')
    if (authUser.role !== 'super_admin' && current.createdById !== authUser.id) {
      throw new ForbiddenError('Kamu hanya dapat menghapus event yang kamu buat sendiri.', 'FORBIDDEN')
    }
    if (current.meetingId) {
      throw new ConflictError('Event pertemuan komsel tidak dapat dihapus dari jadwal umum.', 'LINKED_EVENT')
    }
    await repo.delete(prisma, id)
    return { ok: true }
  },
}
