import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { useOfflineMutation } from '@/application/sync/offlineMutation'
import type { AppMeta } from '@/domain/entities/meta'
import type { CreateEventInput, EventFilters } from '@/domain/repositories/EventRepository'
import type { Event } from '@/domain/types'

export function useEventsQuery(filters: EventFilters = {}, options: { enabled?: boolean } = {}) {
  const { eventRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.event.list(filters),
    queryFn: () => eventRepository.listEvents(filters),
    enabled: authenticated && (options.enabled ?? true),
  })
}

function tempEvent(input: CreateEventInput): Event {
  return {
    id: `temp-event-${Date.now()}`,
    date: input.date,
    time: input.time,
    title: input.title,
    category: input.category,
    location: input.location,
    ...(input.note ? { note: input.note } : {}),
  }
}

function optimisticAddEvent(queryClient: QueryClient, input: CreateEventInput) {
  const event = tempEvent(input)
  const current = queryClient.getQueryData<Event[]>(queryKeys.event.list())
  if (current) queryClient.setQueryData(queryKeys.event.list(), [...current, event])
  const meta = queryClient.getQueryData<AppMeta>(queryKeys.meta.all)
  for (const category of meta?.eventCategories ?? []) {
    const cached = queryClient.getQueryData<Event[]>(queryKeys.event.list({ category }))
    if (cached && category === input.category) {
      queryClient.setQueryData(queryKeys.event.list({ category }), [...cached, event])
    }
  }
}

export function useCreateEventMutation() {
  const { eventRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (input: CreateEventInput) => eventRepository.createEvent(input),
    toSyncEntry: (input) => ({ action: 'addEvent', args: [input] }),
    optimistic: (input, queryClient) => optimisticAddEvent(queryClient, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.event.all })
    },
  })
}
