import { z } from 'zod'
import { idSchema } from '../../lib/schemas.js'

export const createMateriSchema = z.object({
  week: z.string().trim().max(64).optional().default(''),
  title: z.string().trim().min(1, 'Judul wajib diisi.').max(120),
  verse: z.string().trim().max(64).optional().default(''),
  summary: z.string().trim().min(1, 'Ringkasan wajib diisi.').max(1000),
  questions: z.array(z.string().trim().min(1).max(300)).max(30).optional().default([]),
})

export const updateMateriSchema = createMateriSchema.partial()
export const materiIdParams = z.object({ id: idSchema })

export type CreateMateriInput = z.infer<typeof createMateriSchema>
export type UpdateMateriInput = z.infer<typeof updateMateriSchema>
