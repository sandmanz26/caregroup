import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { useOfflineMutation } from '@/application/sync/offlineMutation'
import type { CreatePelayananCheckinInput } from '@/domain/repositories/PelayananRepository'
import type { PelayananCheckin } from '@/domain/types'

export function useMyPelayananQuery(options: { enabled?: boolean } = {}) {
  const { pelayananRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.pelayanan.my(),
    queryFn: () => pelayananRepository.myCheckins(),
    enabled: authenticated && (options.enabled ?? true),
  })
}

export function usePelayananCheckinsQuery(options: { enabled?: boolean } = {}) {
  const { pelayananRepository } = useAppServices()
  const allowed = useAuthStore((state) => {
    if (state.status !== 'authenticated' || !state.user) return false
    return state.user.role === 'admin' || state.user.role === 'super_admin'
  })
  return useQuery({
    queryKey: queryKeys.pelayanan.list(),
    queryFn: () => pelayananRepository.listCheckins(),
    enabled: allowed && (options.enabled ?? true),
  })
}

export function usePelayananRecapQuery(options: { enabled?: boolean } = {}) {
  const { pelayananRepository } = useAppServices()
  const allowed = useAuthStore((state) => state.status === 'authenticated' && state.user?.role === 'super_admin')
  return useQuery({
    queryKey: queryKeys.pelayanan.recap(),
    queryFn: () => pelayananRepository.recap(),
    enabled: allowed && (options.enabled ?? true),
  })
}

export function useCreatePelayananMutation() {
  const { pelayananRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (input: CreatePelayananCheckinInput) => pelayananRepository.createCheckin(input),
    toSyncEntry: (input) => ({ action: 'checkInPelayanan', args: [input] }),
    optimistic: (input, qc) => {
      const user = useAuthStore.getState().user
      const item: PelayananCheckin = {
        id: `temp-pelayanan-${Date.now()}`,
        memberId: user?.memberId ?? null,
        memberName: user?.name ?? '',
        careGroupId: user?.careGroupId ?? null,
        careGroupName: '',
        roleName: input.roleName,
        date: input.date ?? new Date().toISOString().slice(0, 10),
        ...(input.note ? { note: input.note } : {}),
      }
      const current = qc.getQueryData<PelayananCheckin[]>(queryKeys.pelayanan.my()) ?? []
      qc.setQueryData(queryKeys.pelayanan.my(), [item, ...current])
    },
    offlineResult: () => undefined as unknown as PelayananCheckin,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pelayanan.all })
    },
  })
}
