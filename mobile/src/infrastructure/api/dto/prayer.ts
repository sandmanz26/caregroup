import { z } from 'zod'

export const prayerCategorySchema = z.enum(['Kesehatan', 'Keluarga', 'Pekerjaan', 'Syukur', 'Lainnya'])

export const prayerSchema = z.object({
  id: z.string(),
  name: z.string(),
  text: z.string(),
  category: prayerCategorySchema,
  prayedCount: z.number().int(),
  date: z.string(),
  careGroupId: z.string().nullable(),
  isAnonymous: z.boolean(),
  prayedByMe: z.boolean(),
})

export const prayerListSchema = z.array(prayerSchema)

export const createPrayerRequestSchema = z.object({
  text: z.string().trim().min(1, 'Isi pokok doa tidak boleh kosong.').max(1000, 'Isi pokok doa maksimal 1000 karakter.'),
  category: prayerCategorySchema,
  name: z.string().trim().max(80).optional(),
  isAnonymous: z.boolean().optional(),
})

export const prayResultSchema = z.object({
  prayed: z.boolean(),
  prayedCount: z.number().int(),
})

export type PrayerDto = z.infer<typeof prayerSchema>
