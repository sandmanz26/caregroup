import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { useOfflineMutation } from '@/application/sync/offlineMutation'
import type { CreateServiceApplicationInput } from '@/domain/repositories/ServiceApplicationRepository'
import type { ServiceApplication } from '@/domain/types'

export function useServiceApplicationsQuery(options: { enabled?: boolean } = {}) {
  const { serviceApplicationRepository } = useAppServices()
  const authenticated = useAuthStore((state) => {
    if (state.status !== 'authenticated' || !state.user) return false
    return state.user.role !== 'coach'
  })
  return useQuery({
    queryKey: queryKeys.serviceApplication.all,
    queryFn: () => serviceApplicationRepository.listApplications(),
    enabled: authenticated && (options.enabled ?? true),
  })
}

export function useSubmitServiceApplicationMutation() {
  const { serviceApplicationRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (input: CreateServiceApplicationInput) => serviceApplicationRepository.submitApplication(input),
    toSyncEntry: (input) => ({ action: 'submitServiceApplication', args: [input] }),
    optimistic: (input, qc) => {
      const user = useAuthStore.getState().user
      const item: ServiceApplication = {
        id: `temp-app-${Date.now()}`,
        memberId: user?.memberId ?? null,
        memberName: user?.name ?? '',
        careGroupId: user?.careGroupId ?? null,
        careGroupName: '',
        roleId: input.roleId,
        roleName: input.roleId,
        reason: input.reason,
        availability: input.availability,
        date: new Date().toISOString().slice(0, 10),
        reviewed: false,
      }
      const current = qc.getQueryData<ServiceApplication[]>(queryKeys.serviceApplication.all) ?? []
      qc.setQueryData(queryKeys.serviceApplication.all, [item, ...current])
    },
    offlineResult: () => undefined as unknown as ServiceApplication,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.serviceApplication.all })
    },
  })
}

export function useSetApplicationReviewedMutation() {
  const { serviceApplicationRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (vars: { id: string; reviewed: boolean }) =>
      serviceApplicationRepository.setReviewed(vars.id, vars.reviewed),
    toSyncEntry: ({ id }) => ({ action: 'toggleApplicationReviewed', args: [id] }),
    optimistic: ({ id, reviewed }, qc) => {
      qc.setQueryData<ServiceApplication[]>(queryKeys.serviceApplication.all, (old) =>
        old?.map((item) => (item.id === id ? { ...item, reviewed } : item)),
      )
    },
    offlineResult: () => undefined as unknown as ServiceApplication,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.serviceApplication.all })
    },
  })
}
