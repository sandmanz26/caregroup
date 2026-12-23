import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'

export function useMyJourneyQuery(options: { enabled?: boolean } = {}) {
  const { meRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.me.journey(),
    queryFn: () => meRepository.getJourney(),
    enabled: authenticated && (options.enabled ?? true),
  })
}

export function useMyGrowthQuery(options: { enabled?: boolean } = {}) {
  const { meRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.me.growth(),
    queryFn: () => meRepository.getGrowth(),
    enabled: authenticated && (options.enabled ?? true),
  })
}

export function useMyInvitationsQuery(options: { enabled?: boolean } = {}) {
  const { meRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.me.invitations(),
    queryFn: () => meRepository.getInvitations(),
    enabled: authenticated && (options.enabled ?? true),
  })
}
