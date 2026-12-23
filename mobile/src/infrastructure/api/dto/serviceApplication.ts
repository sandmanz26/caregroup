import { z } from 'zod'

export const serviceApplicationSchema = z.object({
  id: z.string(),
  memberId: z.string().nullable().optional(),
  memberName: z.string(),
  careGroupId: z.string().nullable(),
  careGroupName: z.string(),
  roleId: z.enum(['greeter', 'catcher', 'leader', 'pengurus', 'coach', 'shepherd']),
  roleName: z.string(),
  reason: z.string(),
  availability: z.string(),
  date: z.string(),
  reviewed: z.boolean(),
  reviewedAt: z.string().nullable().optional(),
})

export const serviceApplicationListSchema = z.array(serviceApplicationSchema)

export const createServiceApplicationRequestSchema = z.object({
  roleId: z.enum(['greeter', 'catcher', 'leader', 'pengurus', 'coach', 'shepherd']),
  reason: z.string().trim().min(1, 'Alasan & motivasi wajib diisi.').max(500),
  availability: z.string().trim().min(1, 'Kesibukan saat ini wajib diisi.').max(500),
})

export const updateReviewedRequestSchema = z.object({ reviewed: z.boolean() })

export type ServiceApplicationDto = z.infer<typeof serviceApplicationSchema>
