import { z } from 'zod'

export const syncEntrySchema = z.object({
  id: z.string().trim().min(1).max(80),
  action: z.string().trim().min(1).max(80),
  args: z.array(z.unknown()).max(30),
  at: z.number().int().nonnegative(),
})

export const syncPushSchema = z.object({
  entries: z.array(syncEntrySchema).max(100),
})

export const syncPullQuerySchema = z.object({
  since: z.string().trim().max(64).optional(),
})

export type SyncEntry = z.infer<typeof syncEntrySchema>
export type SyncPushInput = z.infer<typeof syncPushSchema>
export type SyncPullQuery = z.infer<typeof syncPullQuerySchema>
