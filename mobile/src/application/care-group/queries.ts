import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'

export function useCareGroupsQuery(options: { enabled?: boolean } = {}) {
  const { careGroupRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.careGroup.list(),
    queryFn: () => careGroupRepository.listCareGroups(),
    enabled: authenticated && (options.enabled ?? true),
  })
}

export function useCareGroupDetailsQuery(options: { enabled?: boolean } = {}) {
  const { careGroupRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.careGroup.details(),
    queryFn: () => careGroupRepository.listCareGroupDetails(),
    enabled: authenticated && (options.enabled ?? true),
  })
}

export function useCareGroupDirectoryQuery(options: { enabled?: boolean } = {}) {
  const { careGroupRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.careGroup.directory(),
    queryFn: () => careGroupRepository.getDirectory(),
    enabled: authenticated && (options.enabled ?? true),
    staleTime: 60_000,
  })
}

export function useCareGroupDetailQuery(groupId: string | null | undefined, options: { enabled?: boolean } = {}) {
  const { careGroupRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.careGroup.detail(groupId ?? ''),
    queryFn: () => careGroupRepository.getDetail(groupId as string),
    enabled: authenticated && !!groupId && (options.enabled ?? true),
  })
}

export function useCareGroupStatisticsQuery(options: { enabled?: boolean } = {}) {
  const { careGroupRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.careGroup.statistics(),
    queryFn: () => careGroupRepository.getStatistics(),
    enabled: authenticated && (options.enabled ?? true),
  })
}
