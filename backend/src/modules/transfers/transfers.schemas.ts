import { z } from 'zod'
import { idSchema } from '../../lib/schemas.js'

export const createTransferRequestSchema = z.object({
  memberId: idSchema,
  toGroupId: idSchema,
  reason: z.string().trim().max(500, 'Alasan maksimal 500 karakter.').optional().default(''),
})

export const listTransferRequestsQuerySchema = z.object({
  status: z.enum(['menunggu', 'dipindahkan', 'ditolak']).optional(),
})

export const resolveTransferRequestSchema = z.object({
  approve: z.boolean(),
})

export type CreateTransferRequestInput = z.infer<typeof createTransferRequestSchema>
export type ListTransferRequestsQuery = z.infer<typeof listTransferRequestsQuerySchema>
export type ResolveTransferRequestInput = z.infer<typeof resolveTransferRequestSchema>
