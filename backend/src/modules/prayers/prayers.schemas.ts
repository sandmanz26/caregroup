import { z } from 'zod'
import { PRAYER_CATEGORIES } from '../../domain/reference-data.js'
import { idSchema } from '../../lib/schemas.js'

export const createPrayerSchema = z.object({
  text: z.string().trim().min(1, 'Isi pokok doa tidak boleh kosong.').max(1000, 'Isi pokok doa maksimal 1000 karakter.'),
  category: z.enum(PRAYER_CATEGORIES),
  name: z.string().trim().max(80).optional(),
  isAnonymous: z.boolean().optional().default(true),
})

export const prayerIdParams = z.object({ id: idSchema })

export type CreatePrayerInput = z.infer<typeof createPrayerSchema>
