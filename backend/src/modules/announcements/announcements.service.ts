import { randomUUID } from 'node:crypto'
import { prisma } from '../../infra/prisma.js'
import { NotFoundError } from '../../lib/errors.js'
import { parseDateOnly, toDateOnly } from '../../domain/date.js'
import { clampText } from '../../domain/validation.js'
import { announcementsRepository as repo } from './announcements.repository.js'
import type { CreateAnnouncementInput, UpdateAnnouncementInput } from './announcements.schemas.js'

function normalizeImages(value: unknown): { id: string; caption: string; url?: string }[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is { id?: unknown; caption?: unknown; url?: unknown } => typeof item === 'object' && item !== null)
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `img-${randomUUID()}`,
      caption: typeof item.caption === 'string' ? item.caption : '',
      ...(typeof item.url === 'string' && item.url ? { url: item.url } : {}),
    }))
}

function toAnnouncementDto(row: { id: string; date: Date; title: string; body: string; images: unknown }) {
  return {
    id: row.id,
    date: toDateOnly(row.date),
    title: row.title,
    body: row.body,
    images: normalizeImages(row.images),
  }
}

function buildImages(input: { id?: string; caption: string; url?: string }[]) {
  return input.map((image) => ({
    id: image.id ?? `img-${randomUUID()}`,
    caption: clampText(image.caption, 255),
    ...(image.url ? { url: clampText(image.url, 500) } : {}),
  }))
}

export const announcementsService = {
  async list() {
    const rows = await repo.findMany(prisma)
    return rows.map(toAnnouncementDto)
  },

  async create(input: CreateAnnouncementInput) {
    const row = await repo.create(prisma, {
      date: parseDateOnly(input.date),
      title: clampText(input.title, 160),
      body: clampText(input.body, 4000, { multiline: true }),
      images: buildImages(input.images),
    })
    return toAnnouncementDto(row)
  },

  async update(id: string, input: UpdateAnnouncementInput) {
    const existing = await repo.findById(prisma, id)
    if (!existing) throw new NotFoundError('Pengumuman tidak ditemukan.', 'ANNOUNCEMENT_NOT_FOUND')
    const row = await repo.update(prisma, id, {
      ...(input.date !== undefined ? { date: parseDateOnly(input.date) } : {}),
      ...(input.title !== undefined ? { title: clampText(input.title, 160) } : {}),
      ...(input.body !== undefined ? { body: clampText(input.body, 4000, { multiline: true }) } : {}),
      ...(input.images !== undefined ? { images: buildImages(input.images) } : {}),
    })
    return toAnnouncementDto(row)
  },

  async remove(id: string) {
    const existing = await repo.findById(prisma, id)
    if (!existing) throw new NotFoundError('Pengumuman tidak ditemukan.', 'ANNOUNCEMENT_NOT_FOUND')
    await repo.delete(prisma, id)
    return { ok: true }
  },
}
