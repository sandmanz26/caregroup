import { z } from 'zod'
import { dateOnlySchema, idSchema } from '../../lib/schemas.js'

const imageSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  caption: z.string().trim().min(1, 'Caption gambar wajib diisi.').max(255),
  url: z.string().trim().max(500).optional(),
})

export const createAnnouncementSchema = z.object({
  date: dateOnlySchema,
  title: z.string().trim().min(1, 'Judul wajib diisi.').max(160),
  body: z.string().trim().min(1, 'Isi pengumuman wajib diisi.').max(4000),
  images: z.array(imageSchema).max(10).optional().default([]),
})

export const updateAnnouncementSchema = createAnnouncementSchema.partial()
export const announcementIdParams = z.object({ id: idSchema })

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>
