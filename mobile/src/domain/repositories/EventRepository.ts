import type { Event, EventCategory } from '../types'

export interface EventFilters {
  category?: EventCategory
  from?: string
  to?: string
}

export interface CreateEventInput {
  date: string
  time: string
  title: string
  category: EventCategory
  location: string
  note?: string
}

export interface EventRepository {
  listEvents(filters?: EventFilters): Promise<Event[]>
  createEvent(input: CreateEventInput): Promise<Event>
}
