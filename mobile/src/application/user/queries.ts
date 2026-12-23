import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useOfflineMutation } from '@/application/sync/offlineMutation'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'
import type { CreateUserInput } from '@/domain/repositories/UserRepository'
import type { Role } from '@/domain/types'

function useIsSuperAdmin(): boolean {
  return useAuthStore((state) => state.status === 'authenticated' && state.user?.role === 'super_admin')
}

export function useUsersQuery(role?: Role, options: { enabled?: boolean } = {}) {
  const { userRepository } = useAppServices()
  const allowed = useIsSuperAdmin()
  return useQuery({
    queryKey: queryKeys.user.list(role),
    queryFn: () => userRepository.listUsers(role),
    enabled: allowed && (options.enabled ?? true),
  })
}

export function usePendingRegistrationsQuery(options: { enabled?: boolean } = {}) {
  const { userRepository } = useAppServices()
  const allowed = useIsSuperAdmin()
  return useQuery({
    queryKey: queryKeys.user.pending(),
    queryFn: () => userRepository.listPendingRegistrations(),
    enabled: allowed && (options.enabled ?? true),
  })
}

export function useCreateUserMutation() {
  const { userRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateUserInput) => userRepository.createUser(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.user.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.careGroup.all })
    },
  })
}

export function useApprovePendingMutation() {
  const { userRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: { id: string; careGroupId: string }) =>
      userRepository.approvePendingRegistration(vars.id, vars.careGroupId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.user.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.careGroup.all })
    },
  })
}

export function useRejectPendingMutation() {
  const { userRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (id: string) => userRepository.rejectPendingRegistration(id),
    toSyncEntry: (id) => ({ action: 'rejectPendingRegistration', args: [id] }),
    optimistic: (id, qc) => {
      qc.setQueryData<{ id: string }[]>(queryKeys.user.pending(), (old) => old?.filter((item) => item.id !== id))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.user.all })
    },
  })
}
