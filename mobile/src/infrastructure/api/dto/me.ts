import { z } from 'zod'

const tierSchema = z.object({
  id: z.string(),
  label: z.string(),
  color: z.enum(['hijau', 'kuning', 'merah', 'coklat']),
  windowDays: z.number().int(),
  threshold: z.number().int(),
})

const tierStatsSchema = z.object({
  totalAllTime: z.number().int(),
  currentTier: tierSchema.nullable(),
  nextTier: tierSchema.nullable(),
  nextTierCount: z.number().int(),
})

export const journeySchema = z.object({
  rooted: z.object({
    stats: tierStatsSchema,
    pct: z.number(),
    meta: z.string(),
    total: z.number().int(),
  }),
  branching: z.object({
    stats: tierStatsSchema,
    pct: z.number(),
    meta: z.string(),
    total: z.number().int(),
  }),
  growing: z.object({
    stats: tierStatsSchema,
    pct: z.number(),
    meta: z.string(),
    total: z.number().int(),
  }),
  fruitful: z.object({
    stageIndex: z.number().int(),
    pct: z.number(),
    meta: z.string(),
  }),
})

export const growthSchema = z.object({
  milestones: z.array(
    z.object({
      id: z.enum(['first', 'second', 'third', 'cgLeader', 'cgCoach']),
      label: z.string(),
    }),
  ),
  growthDates: z.record(z.string(), z.string().nullable()),
  otherTrainings: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      date: z.string().nullable(),
    }),
  ),
})

export const invitationSchema = z.object({
  id: z.string(),
  memberId: z.string(),
  careGroupId: z.string().nullable(),
  invitedName: z.string(),
  date: z.string(),
})

export const invitationsSchema = z.array(invitationSchema)

export const createInvitationRequestSchema = z.object({
  invitedName: z.string().trim().min(1, 'Nama orang yang diajak wajib diisi.').max(120),
})

export type JourneyDto = z.infer<typeof journeySchema>
export type GrowthDto = z.infer<typeof growthSchema>
export type InvitationDto = z.infer<typeof invitationSchema>
