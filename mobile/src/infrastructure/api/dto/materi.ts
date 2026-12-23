import { z } from 'zod'

export const materiSchema = z.object({
  id: z.string(),
  week: z.string(),
  title: z.string(),
  verse: z.string(),
  summary: z.string(),
  questions: z.array(z.string()),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})

export const materiListSchema = z.array(materiSchema)

export const createMateriRequestSchema = z.object({
  week: z.string().trim().max(64).optional().default(''),
  title: z.string().trim().min(1, 'Judul wajib diisi.').max(120),
  verse: z.string().trim().max(64).optional().default(''),
  summary: z.string().trim().min(1, 'Ringkasan wajib diisi.').max(1000),
  questions: z.array(z.string().trim().min(1).max(300)).max(30).optional().default([]),
})
export type MateriDto = z.infer<typeof materiSchema>
