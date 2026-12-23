import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'

export function useMetaQuery(options: { enabled?: boolean } = {}) {
  const { metaRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.meta.all,
    queryFn: () => metaRepository.getMeta(),
    enabled: authenticated && (options.enabled ?? true),
    staleTime: 5 * 60 * 1000,
  })
}
