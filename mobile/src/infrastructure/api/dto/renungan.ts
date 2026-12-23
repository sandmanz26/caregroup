import { z } from 'zod'

export const renunganCommentSchema = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  memberName: z.string(),
  text: z.string(),
  date: z.string(),
})

export const renunganSchema = z.object({
  id: z.string(),
  date: z.string(),
  title: z.string(),
  verse: z.string(),
  verseText: z.string(),
  image: z.object({
    caption: z.string(),
    url: z.string().nullable().optional(),
  }),
  text: z.array(z.string()),
  audioLabel: z.string(),
  prayerGuide: z.string(),
  likes: z.number().int(),
  comments: z.array(renunganCommentSchema),
  likedByMe: z.boolean(),
  read: z.boolean(),
})

export const renunganListSchema = z.array(renunganSchema)

export const renunganLikeResultSchema = z.object({
  liked: z.boolean(),
  likes: z.number().int(),
})

export const renunganCheckinResultSchema = z.object({
  date: z.string(),
  alreadyDone: z.boolean(),
})

export const createCommentRequestSchema = z.object({
  text: z.string().trim().min(1, 'Komentar tidak boleh kosong.').max(500, 'Komentar maksimal 500 karakter.'),
})

export type RenunganDto = z.infer<typeof renunganSchema>
export type RenunganCommentDto = z.infer<typeof renunganCommentSchema>
