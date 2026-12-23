import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { useOfflineMutation } from '@/application/sync/offlineMutation'
import type { CreateMateriInput } from '@/domain/repositories/MateriRepository'
import type { Materi } from '@/domain/types'

export function useMateriQuery(options: { enabled?: boolean } = {}) {
  const { materiRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.materi.all,
    queryFn: () => materiRepository.listMateri(),
    enabled: authenticated && (options.enabled ?? true),
  })
}

export function useCreateMateriMutation() {
  const { materiRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (input: CreateMateriInput) => materiRepository.createMateri(input),
    toSyncEntry: (input) => ({ action: 'addMateri', args: [input] }),
    optimistic: (input, queryClient) => {
      const item: Materi = {
        id: `temp-materi-${Date.now()}`,
        week: input.week,
        title: input.title,
        verse: input.verse,
        summary: input.summary,
        questions: input.questions,
      }
      const current = queryClient.getQueryData<Materi[]>(queryKeys.materi.all) ?? []
      queryClient.setQueryData(queryKeys.materi.all, [item, ...current])
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.materi.all })
    },
  })
}
