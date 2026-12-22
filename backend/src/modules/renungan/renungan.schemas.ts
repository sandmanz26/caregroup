import { z } from 'zod'
import { dateOnlySchema, idSchema } from '../../lib/schemas.js'

export const createCommentSchema = z.object({
  text: z.string().trim().min(1, 'Komentar tidak boleh kosong.').max(500, 'Komentar maksimal 500 karakter.'),
})

export const createRenunganSchema = z.object({
  date: dateOnlySchema,
  title: z.string().trim().min(1).max(160),
  verse: z.string().trim().min(1).max(64),
  verseText: z.string().trim().min(1).max(2000),
  imageCaption: z.string().trim().max(255).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  text: z.array(z.string().trim().min(1).max(4000)).min(1, 'Minimal satu paragraf.').max(30),
  audioLabel: z.string().trim().min(1).max(64).default('Dengarkan'),
  prayerGuide: z.string().trim().min(1).max(2000),
})

export const updateRenunganSchema = createRenunganSchema.partial()

export const renunganIdParams = z.object({ id: idSchema })

export type CreateCommentInput = z.infer<typeof createCommentSchema>
export type CreateRenunganInput = z.infer<typeof createRenunganSchema>
export type UpdateRenunganInput = z.infer<typeof updateRenunganSchema>
