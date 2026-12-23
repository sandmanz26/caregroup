import { z } from 'zod'
import { announcementsSchema } from './announcement'
import { userDtoSchema } from './auth'
import {
  careGroupDetailSchema,
  careGroupDirectoryItemSchema,
  careGroupStatisticsSchema,
} from './careGroup'
import { eventsSchema } from './event'
import { materiListSchema } from './materi'
import { growthSchema, invitationsSchema, journeySchema } from './me'
import { appMetaSchema } from './meta'
import { pelayananCheckinListSchema } from './pelayanan'
import { prayerListSchema } from './prayer'
import { renunganListSchema } from './renungan'
import { serviceApplicationListSchema } from './serviceApplication'
import { transferListSchema } from './transfer'
import { managedUsersListSchema, pendingRegistrationListSchema } from './user'

export const syncOutboxEntrySchema = z.object({
  id: z.string().trim().min(1).max(80),
  action: z.string().trim().min(1).max(80),
  args: z.array(z.unknown()).max(30),
  at: z.number().int().nonnegative(),
})

export const syncPushRequestSchema = z.object({
  entries: z.array(syncOutboxEntrySchema).max(100),
})

export const syncAckSchema = z.object({
  id: z.string(),
  ok: z.boolean(),
  retryable: z.boolean().optional(),
  code: z.string().optional(),
  error: z.string().optional(),
})

export const syncPushResultSchema = z.object({
  acks: z.array(syncAckSchema),
  cursor: z.string().optional(),
})

export const syncPullResultSchema = z.object({
  cursor: z.string(),
  changes: z.array(
    z.object({
      type: z.literal('snapshot'),
      data: z.unknown(),
    }),
  ),
})

export const syncSnapshotSchema = z.object({
  user: userDtoSchema,
  today: z.string().optional(),
  meta: appMetaSchema,
  careGroups: z.array(careGroupDetailSchema),
  careGroupDirectory: z.array(careGroupDirectoryItemSchema),
  materi: materiListSchema,
  events: eventsSchema,
  announcements: announcementsSchema,
  renungan: renunganListSchema,
  prayers: prayerListSchema,
  pelayananCheckins: pelayananCheckinListSchema,
  serviceApplications: serviceApplicationListSchema,
  transferRequests: transferListSchema,
  invitations: invitationsSchema,
  journey: journeySchema,
  growth: growthSchema,
  statistics: careGroupStatisticsSchema.nullable().optional(),
  users: managedUsersListSchema.optional().default([]),
  pendingRegistrations: pendingRegistrationListSchema.optional().default([]),
})

export type SyncSnapshotDto = z.infer<typeof syncSnapshotSchema>
