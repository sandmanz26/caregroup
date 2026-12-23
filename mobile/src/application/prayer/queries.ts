import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { useOfflineMutation } from '@/application/sync/offlineMutation'
import type { CreatePrayerInput, PrayResult } from '@/domain/repositories/PrayerRepository'
import type { Prayer } from '@/domain/types'

function useCanUsePrayers(): boolean {
  return useAuthStore((state) => {
    if (state.status !== 'authenticated' || !state.user) return false
    return state.user.role === 'coach' || state.user.role === 'super_admin'
  })
}

export function usePrayersQuery(options: { enabled?: boolean } = {}) {
  const { prayerRepository } = useAppServices()
  const canUse = useCanUsePrayers()
  return useQuery({
    queryKey: queryKeys.prayer.all,
    queryFn: () => prayerRepository.listPrayers(),
    enabled: canUse && (options.enabled ?? true),
  })
}

export function useCreatePrayerMutation() {
  const { prayerRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (input: CreatePrayerInput) => prayerRepository.createPrayer(input),
    toSyncEntry: (input) => ({ action: 'addPrayer', args: [input] }),
    optimistic: (input, queryClient) => {
      const user = useAuthStore.getState().user
      const isAnonymous = input.isAnonymous !== false
      const prayer: Prayer = {
        id: `temp-prayer-${Date.now()}`,
        name: isAnonymous ? 'Anonim' : input.name?.trim() || user?.name || 'Anonim',
        text: input.text,
        category: input.category,
        prayedCount: 0,
        date: new Date().toISOString().slice(0, 10),
        careGroupId: user?.careGroupId ?? null,
        isAnonymous,
        prayedByMe: false,
      }
      const current = queryClient.getQueryData<Prayer[]>(queryKeys.prayer.all) ?? []
      queryClient.setQueryData(queryKeys.prayer.all, [prayer, ...current])
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.prayer.all })
    },
  })
}

function offlinePrayResult(prayerId: string, queryClient: QueryClient): PrayResult {
  const current = queryClient.getQueryData<Prayer[]>(queryKeys.prayer.all) ?? []
  const prayer = current.find((item) => item.id === prayerId)
  if (prayer?.prayedByMe) return { prayed: true, prayedCount: prayer.prayedCount }
  return { prayed: true, prayedCount: (prayer?.prayedCount ?? 0) + 1 }
}

export function usePrayMutation() {
  const { prayerRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (prayerId: string) => prayerRepository.pray(prayerId),
    toSyncEntry: (prayerId) => ({ action: 'prayFor', args: [prayerId] }),
    offlineResult: (prayerId, qc) => offlinePrayResult(prayerId, qc),
    onSuccess: (result, prayerId) => {
      queryClient.setQueryData<Prayer[]>(queryKeys.prayer.all, (old) =>
        old?.map((prayer) =>
          prayer.id === prayerId
            ? { ...prayer, prayedByMe: result.prayed, prayedCount: result.prayedCount }
            : prayer,
        ),
      )
      void queryClient.invalidateQueries({ queryKey: queryKeys.prayer.all })
    },
  })
}
