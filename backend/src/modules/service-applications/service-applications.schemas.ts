import { z } from 'zod'
import { SERVICE_ROLE_IDS } from '../../domain/reference-data.js'
import { idSchema, paginationSchema } from '../../lib/schemas.js'

export const createServiceApplicationSchema = z.object({
  roleId: z
    .string()
    .trim()
    .refine((value) => (SERVICE_ROLE_IDS as readonly string[]).includes(value), { message: 'Peran pelayanan tidak dikenal.' }),
  reason: z.string().trim().min(1, 'Alasan & motivasi wajib diisi.').max(500),
  availability: z.string().trim().min(1, 'Kesibukan saat ini wajib diisi.').max(500),
})

const booleanQuery = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional()

export const listServiceApplicationsQuerySchema = paginationSchema.extend({
  reviewed: booleanQuery,
  careGroupId: idSchema.optional(),
})

export const updateReviewedSchema = z.object({
  reviewed: z.boolean(),
})

export const applicationIdParams = z.object({ id: idSchema })

export type CreateServiceApplicationInput = z.infer<typeof createServiceApplicationSchema>
export type ListServiceApplicationsQuery = z.infer<typeof listServiceApplicationsQuerySchema>
export type UpdateReviewedInput = z.infer<typeof updateReviewedSchema>
