import { prisma } from '../../infra/prisma.js'
import { NotFoundError } from '../../lib/errors.js'
import { clampText } from '../../domain/validation.js'
import { materiRepository as repo } from './materi.repository.js'
import type { CreateMateriInput, UpdateMateriInput } from './materi.schemas.js'

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

function toMateriDto(row: {
  id: string
  week: string
  title: string
  verse: string
  summary: string
  questions: unknown
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: row.id,
    week: row.week,
    title: row.title,
    verse: row.verse,
    summary: row.summary,
    questions: stringArray(row.questions),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export const materiService = {
  async list() {
    const rows = await repo.findMany(prisma)
    return rows.map(toMateriDto)
  },

  async create(input: CreateMateriInput) {
    const row = await repo.create(prisma, {
      week: clampText(input.week, 64),
      title: clampText(input.title, 120),
      verse: clampText(input.verse, 64),
      summary: clampText(input.summary, 1000, { multiline: true }),
      questions: input.questions.map((q) => clampText(q, 300)),
    })
    return toMateriDto(row)
  },

  async update(id: string, input: UpdateMateriInput) {
    const existing = await repo.findById(prisma, id)
    if (!existing) throw new NotFoundError('Materi tidak ditemukan.', 'MATERI_NOT_FOUND')
    const row = await repo.update(prisma, id, {
      ...(input.week !== undefined ? { week: clampText(input.week, 64) } : {}),
      ...(input.title !== undefined ? { title: clampText(input.title, 120) } : {}),
      ...(input.verse !== undefined ? { verse: clampText(input.verse, 64) } : {}),
      ...(input.summary !== undefined ? { summary: clampText(input.summary, 1000, { multiline: true }) } : {}),
      ...(input.questions !== undefined ? { questions: input.questions.map((q) => clampText(q, 300)) } : {}),
    })
    return toMateriDto(row)
  },

  async remove(id: string) {
    const existing = await repo.findById(prisma, id)
    if (!existing) throw new NotFoundError('Materi tidak ditemukan.', 'MATERI_NOT_FOUND')
    await repo.delete(prisma, id)
    return { ok: true }
  },
}
