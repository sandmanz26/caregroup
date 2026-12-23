import { z } from 'zod'

export const transferSchema = z.object({
  id: z.string(),
  memberId: z.string(),
  memberName: z.string(),
  fromGroupId: z.string(),
  fromGroupName: z.string(),
  toGroupId: z.string(),
  toGroupName: z.string(),
  reason: z.string(),
  requestedBy: z.string(),
  date: z.string(),
  status: z.enum(['menunggu', 'dipindahkan', 'ditolak']),
})

export const transferListSchema = z.array(transferSchema)

export const createTransferRequestSchema = z.object({
  memberId: z.string().min(1, 'Pilih anggota.'),
  toGroupId: z.string().min(1, 'Pilih Care Group tujuan.'),
  reason: z.string().trim().max(500, 'Alasan maksimal 500 karakter.').optional().default(''),
})

export const resolveTransferRequestSchema = z.object({
  approve: z.boolean(),
})

export type TransferDto = z.infer<typeof transferSchema>
