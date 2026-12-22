import { z } from 'zod'
import { EVENT_CATEGORIES } from '../../domain/reference-data.js'
import { dateOnlySchema } from '../../lib/schemas.js'

export const eventCategorySchema = z.enum(EVENT_CATEGORIES)

export const createEventSchema = z.object({
  title: z.string().trim().min(1, 'Judul wajib diisi.').max(120),
  date: dateOnlySchema,
  time: z.string().trim().max(20).optional().default(''),
  category: eventCategorySchema,
  location: z.string().trim().max(120).optional().default(''),
  note: z.string().trim().max(200).nullable().optional(),
})

export const updateEventSchema = createEventSchema.partial()

export const listEventsQuerySchema = z.object({
  category: eventCategorySchema.optional(),
  from: dateOnlySchema.optional(),
  to: dateOnlySchema.optional(),
})

export type CreateEventInput = z.infer<typeof createEventSchema>
export type UpdateEventInput = z.infer<typeof updateEventSchema>
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>
