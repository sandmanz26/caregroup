import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'

export function useAnnouncementsQuery(options: { enabled?: boolean } = {}) {
  const { announcementRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.announcement.all,
    queryFn: () => announcementRepository.listAnnouncements(),
    enabled: authenticated && (options.enabled ?? true),
  })
}
