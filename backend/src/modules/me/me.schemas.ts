import { z } from 'zod'
import { GROWTH_MILESTONE_IDS } from '../../domain/reference-data.js'
import { dateOnlySchema, idSchema } from '../../lib/schemas.js'

export const milestoneParamsSchema = z.object({
  milestoneId: z.enum(GROWTH_MILESTONE_IDS, { message: 'Milestone tidak dikenal.' }),
})

export const setGrowthDateSchema = z.object({
  date: z.union([dateOnlySchema, z.null()]),
})

export const addOtherTrainingSchema = z.object({
  name: z.string().trim().min(1, 'Nama pelatihan wajib diisi.').max(160),
  date: dateOnlySchema.nullable().optional(),
})

export const addInvitationSchema = z.object({
  invitedName: z.string().trim().min(1, 'Nama orang yang diajak wajib diisi.').max(120),
})

export const otherTrainingParamsSchema = z.object({ id: idSchema })

export type SetGrowthDateInput = z.infer<typeof setGrowthDateSchema>
export type AddOtherTrainingInput = z.infer<typeof addOtherTrainingSchema>
export type AddInvitationInput = z.infer<typeof addInvitationSchema>
