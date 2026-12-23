import { z } from 'zod'

export const announcementSchema = z.object({
  id: z.string(),
  date: z.string(),
  title: z.string(),
  body: z.string(),
  images: z.array(
    z.object({
      id: z.string(),
      caption: z.string(),
      url: z.string().optional(),
    }),
  ),
})

export const announcementsSchema = z.array(announcementSchema)
export type AnnouncementDto = z.infer<typeof announcementSchema>
