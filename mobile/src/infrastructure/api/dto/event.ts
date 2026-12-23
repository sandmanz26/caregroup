import { z } from 'zod'

export const eventSchema = z.object({
  id: z.string(),
  date: z.string(),
  time: z.string(),
  title: z.string(),
  category: z.enum(['Ibadah', 'Care Group', 'Coaching', 'Training', 'Acara Khusus']),
  location: z.string(),
  note: z.string().nullable().optional(),
  milestoneId: z.enum(['first', 'second', 'third', 'cgLeader', 'cgCoach']).nullable().optional(),
  meetingId: z.string().nullable().optional(),
  createdById: z.string().nullable().optional(),
})

export const eventsSchema = z.array(eventSchema)

export const createEventRequestSchema = z.object({
  title: z.string().trim().min(1, 'Judul wajib diisi.').max(120),
  date: z.string().min(1, 'Tanggal wajib diisi.'),
  time: z.string().trim().max(20).optional().default(''),
  category: z.enum(['Ibadah', 'Care Group', 'Coaching', 'Training', 'Acara Khusus']),
  location: z.string().trim().max(120).optional().default(''),
  note: z.string().trim().max(200).nullable().optional(),
})
export type EventDto = z.infer<typeof eventSchema>
