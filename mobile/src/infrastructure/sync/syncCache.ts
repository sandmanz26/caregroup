import type { QueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/application/queryKeys'
import { syncSnapshotSchema, type SyncSnapshotDto } from '@/infrastructure/api/dto/sync'
import { ApiError } from '@/infrastructure/api/errors'
import { toAnnouncement, toEvent, toMateri, toPrayer, toRenungan } from '@/infrastructure/api/mappers/contentMapper'
import {
  toCareGroupDetail,
  toCareGroupDirectoryItem,
  toCareGroupStatistics,
  toCareGroupSummary,
} from '@/infrastructure/api/mappers/careGroupMapper'
import { toMyGrowth, toMyInvitation, toMyJourney } from '@/infrastructure/api/mappers/meMapper'
import { toAppMeta } from '@/infrastructure/api/mappers/metaMapper'
import { toPelayananCheckin, toServiceApplication, toTransferRequest } from '@/infrastructure/api/mappers/moduleMapper'
import { toManagedUser, toPendingRegistration } from '@/infrastructure/api/mappers/userMapper'

export function parseSyncSnapshot(raw: unknown): SyncSnapshotDto {
  const parsed = syncSnapshotSchema.safeParse(raw)
  if (!parsed.success) {
    throw new ApiError('Snapshot sinkronisasi tidak valid.', {
      code: 'INVALID_SYNC_SNAPSHOT',
      details: parsed.error.issues,
    })
  }
  return parsed.data
}

/**
 * Hydrates the React Query cache from the role-scoped `/sync/pull` snapshot.
 * Used both live (after pull) and from the encrypted offline snapshot on launch.
 */
export function applySnapshotToQueryCache(queryClient: QueryClient, raw: unknown): SyncSnapshotDto {
  const snapshot = parseSyncSnapshot(raw)
  const meta = toAppMeta(snapshot.meta)
  queryClient.setQueryData(queryKeys.meta.all, meta)

  const careGroupDetails = snapshot.careGroups.map(toCareGroupDetail)
  queryClient.setQueryData(queryKeys.careGroup.details(), careGroupDetails)
  queryClient.setQueryData(queryKeys.careGroup.list(), snapshot.careGroups.map(toCareGroupSummary))
  for (const detail of careGroupDetails) {
    queryClient.setQueryData(queryKeys.careGroup.detail(detail.id), detail)
  }
  queryClient.setQueryData(
    queryKeys.careGroup.directory(),
    snapshot.careGroupDirectory.map(toCareGroupDirectoryItem),
  )
  if (snapshot.statistics) {
    queryClient.setQueryData(queryKeys.careGroup.statistics(), toCareGroupStatistics(snapshot.statistics))
  }

  queryClient.setQueryData(queryKeys.materi.all, snapshot.materi.map(toMateri))

  const events = snapshot.events.map(toEvent)
  queryClient.setQueryData(queryKeys.event.list(), events)
  for (const category of meta.eventCategories) {
    queryClient.setQueryData(queryKeys.event.list({ category }), events.filter((event) => event.category === category))
  }

  queryClient.setQueryData(queryKeys.announcement.all, snapshot.announcements.map(toAnnouncement))
  queryClient.setQueryData(queryKeys.renungan.list(), snapshot.renungan.map(toRenungan))
  queryClient.setQueryData(queryKeys.prayer.all, snapshot.prayers.map(toPrayer))

  const checkins = snapshot.pelayananCheckins.map(toPelayananCheckin)
  const role = snapshot.user.role
  if (role === 'jemaat' || role === 'coach') {
    queryClient.setQueryData(queryKeys.pelayanan.my(), checkins)
  } else {
    queryClient.setQueryData(queryKeys.pelayanan.list(), checkins)
    const memberId = snapshot.user.memberId
    queryClient.setQueryData(
      queryKeys.pelayanan.my(),
      memberId ? checkins.filter((checkin) => checkin.memberId === memberId) : [],
    )
  }

  queryClient.setQueryData(
    queryKeys.serviceApplication.all,
    snapshot.serviceApplications.map(toServiceApplication),
  )

  const transfers = snapshot.transferRequests.map(toTransferRequest)
  queryClient.setQueryData(queryKeys.transfer.list(role === 'jemaat' ? 'me' : undefined), transfers)

  queryClient.setQueryData(queryKeys.me.invitations(), snapshot.invitations.map(toMyInvitation))
  queryClient.setQueryData(queryKeys.me.journey(), toMyJourney(snapshot.journey))
  const growth = toMyGrowth(snapshot.growth)
  queryClient.setQueryData(queryKeys.me.growth(), growth)

  const users = snapshot.users.map(toManagedUser)
  queryClient.setQueryData(queryKeys.user.list(), users)
  for (const userRole of ['jemaat', 'admin', 'coach', 'super_admin'] as const) {
    queryClient.setQueryData(
      queryKeys.user.list(userRole),
      users.filter((user) => user.role === userRole),
    )
  }
  queryClient.setQueryData(queryKeys.user.pending(), snapshot.pendingRegistrations.map(toPendingRegistration))

  return snapshot
}

