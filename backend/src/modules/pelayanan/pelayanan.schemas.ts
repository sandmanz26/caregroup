import { z } from 'zod'
import { PRESENSI_PELAYANAN_LIST } from '../../domain/reference-data.js'
import { dateOnlySchema, idSchema, paginationSchema } from '../../lib/schemas.js'

export const createPelayananCheckinSchema = z.object({
  roleName: z
    .string()
    .trim()
    .min(1, 'Pilih pelayanan yang kamu jalani.')
    .max(64)
    .refine((value) => PRESENSI_PELAYANAN_LIST.includes(value), {
      message: 'Bidang pelayanan tidak dikenal.',
    }),
  date: dateOnlySchema.optional(),
  note: z.string().trim().max(200, 'Catatan maksimal 200 karakter.').nullable().optional(),
})

export const listPelayananCheckinsQuerySchema = paginationSchema.extend({
  careGroupId: idSchema.optional(),
  memberId: idSchema.optional(),
})

export const recapQuerySchema = z.object({
  careGroupId: idSchema.optional(),
})

export type CreatePelayananCheckinInput = z.infer<typeof createPelayananCheckinSchema>
export type ListPelayananCheckinsQuery = z.infer<typeof listPelayananCheckinsQuerySchema>
export type RecapQuery = z.infer<typeof recapQuerySchema>
