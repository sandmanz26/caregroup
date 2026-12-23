import { z } from 'zod'

export const pelayananCheckinSchema = z.object({
  id: z.string(),
  memberId: z.string().nullable(),
  memberName: z.string(),
  careGroupId: z.string().nullable(),
  careGroupName: z.string(),
  roleName: z.string(),
  date: z.string(),
  note: z.string().nullable().optional(),
})

export const pelayananCheckinListSchema = z.array(pelayananCheckinSchema)

export const createPelayananCheckinRequestSchema = z.object({
  roleName: z.string().trim().min(1, 'Pilih pelayanan yang kamu jalani.').max(64),
  date: z.string().min(1).optional(),
  note: z.string().trim().max(200).nullable().optional(),
})

const recapMemberSchema = z.object({
  memberId: z.string().nullable(),
  name: z.string(),
  careGroupName: z.string(),
  count: z.number().int(),
  last: z.string(),
})

export const serviceRecapRoleSchema = z.object({
  roleName: z.string(),
  memberCount: z.number().int(),
  totalCheckins: z.number().int(),
  members: z.array(recapMemberSchema),
})

export const serviceRecapListSchema = z.array(serviceRecapRoleSchema)

export type PelayananCheckinDto = z.infer<typeof pelayananCheckinSchema>
