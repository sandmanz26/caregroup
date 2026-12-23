import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { useOfflineMutation } from '@/application/sync/offlineMutation'
import type { CreateTransferInput } from '@/domain/repositories/TransferRepository'
import type { TransferRequest, TransferStatus } from '@/domain/types'

export function useTransfersQuery(status?: TransferStatus, options: { enabled?: boolean } = {}) {
  const { transferRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.transfer.list(status),
    queryFn: () => transferRepository.listTransfers(status),
    enabled: authenticated && (options.enabled ?? true),
  })
}

export function useMyTransfersQuery(options: { enabled?: boolean } = {}) {
  const { transferRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.transfer.list('me'),
    queryFn: () => transferRepository.listMyTransfers(),
    enabled: authenticated && (options.enabled ?? true),
  })
}

export function useCreateTransferMutation() {
  const { transferRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (input: CreateTransferInput) => transferRepository.createTransfer(input),
    toSyncEntry: (input) => ({ action: 'requestMemberTransfer', args: [input] }),
    offlineResult: () => undefined as unknown as TransferRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.transfer.all })
    },
  })
}

export function useResolveTransferMutation() {
  const { transferRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (vars: { id: string; approve: boolean }) => transferRepository.resolveTransfer(vars.id, vars.approve),
    toSyncEntry: ({ id, approve }) => ({ action: 'resolveTransferRequest', args: [id, approve] }),
    optimistic: ({ id, approve }, qc) => {
      qc.setQueryData<TransferRequest[]>(queryKeys.transfer.list(undefined), (old) =>
        old?.map((item) =>
          item.id === id ? { ...item, status: approve ? 'dipindahkan' : 'ditolak' } : item,
        ),
      )
    },
    offlineResult: () => undefined as unknown as TransferRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.transfer.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.careGroup.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.all })
    },
  })
}
