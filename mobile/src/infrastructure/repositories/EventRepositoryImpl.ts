import type { Event } from '@/domain/types'
import type { CreateEventInput, EventFilters, EventRepository } from '@/domain/repositories/EventRepository'
import { apiClient } from '@/infrastructure/api/client'
import { createEventRequestSchema, eventSchema, eventsSchema } from '@/infrastructure/api/dto/event'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import { toEvent } from '@/infrastructure/api/mappers/contentMapper'

export const eventRepository: EventRepository = {
  async listEvents(filters: EventFilters = {}): Promise<Event[]> {
    const response = await apiClient.get('/events', {
      params: {
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.from ? { from: filters.from } : {}),
        ...(filters.to ? { to: filters.to } : {}),
      },
    })
    const data = parseApiResponse(eventsSchema, response.data)
    return data.map(toEvent)
  },

  async createEvent(input: CreateEventInput): Promise<Event> {
    const payload = parseApiInput(createEventRequestSchema, input)
    const response = await apiClient.post('/events', payload)
    const data = parseApiResponse(eventSchema, response.data)
    return toEvent(data)
  },
}
