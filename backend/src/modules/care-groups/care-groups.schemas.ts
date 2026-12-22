import { z } from 'zod'
import {
  CARE_GROUP_CATEGORIES,
  MEMBER_ROLES,
} from '../../domain/reference-data.js'
import { dateOnlySchema, idSchema, monthDaySchema, phoneSchema } from '../../lib/schemas.js'

export const categorySchema = z.enum(CARE_GROUP_CATEGORIES)
export const memberRoleSchema = z.enum(MEMBER_ROLES)

export const createCareGroupSchema = z.object({
  name: z.string().trim().min(2, 'Nama Care Group minimal 2 karakter.').max(160).optional(),
  category: categorySchema,
  leaderName: z.string().trim().min(2, 'Nama Ketua Komsel minimal 2 karakter.').max(80),
  meetingDay: z.string().trim().max(20).optional().default(''),
  meetingTime: z.string().trim().max(10).optional().default(''),
  meetingLocation: z.string().trim().max(255).optional().default(''),
  frequency: z.string().trim().max(64).optional().default(''),
})

export const updateCareGroupSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  category: categorySchema.optional(),
  quote: z.string().trim().max(500).nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  meetingDay: z.string().trim().max(20).optional(),
  meetingTime: z.string().trim().max(10).optional(),
  meetingLocation: z.string().trim().max(255).optional(),
  frequency: z.string().trim().max(64).optional(),
})

export const setDescriptionSchema = z.object({
  description: z.string().trim().max(1000, 'Deskripsi maksimal 1000 karakter.'),
})

export const setJobdeskSchema = z.object({
  items: z
    .array(z.string().trim().min(1, 'Butir jobdesk tidak boleh kosong.').max(200))
    .max(30, 'Maksimal 30 butir jobdesk.'),
})

export const assignLeaderSchema = z.object({
  memberId: idSchema,
})

export const assignCoachSchema = z.object({
  coachId: idSchema.nullable(),
})

export const addMemberSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120),
  phone: z.union([phoneSchema, z.literal(''), z.null()]).optional(),
  address: z.string().trim().max(200).nullable().optional(),
  university: z.string().trim().max(100).nullable().optional(),
  birthDate: z.union([monthDaySchema, z.literal(''), z.null()]).optional(),
})

export const updateMemberSchema = addMemberSchema.partial()

export const moveMemberSchema = z.object({
  toGroupId: idSchema,
})

export const meetingSchema = z.object({
  date: dateOnlySchema,
  topic: z.string().trim().min(1, 'Topik wajib diisi.').max(120),
  description: z.string().trim().max(1000).nullable().optional(),
})

export const updateMeetingSchema = meetingSchema

export const attendanceSchema = z
  .object({
    present: z.boolean().optional(),
    note: z.string().trim().max(200, 'Keterangan maksimal 200 karakter.').nullable().optional(),
  })
  .refine((value) => value.present !== undefined || value.note !== undefined, {
    message: 'Isi minimal salah satu dari present atau note.',
  })

export const activityPhotoSchema = z.object({
  caption: z.string().trim().min(1).max(255),
  date: dateOnlySchema,
  url: z.string().trim().max(500).optional(),
})

export type CreateCareGroupInput = z.infer<typeof createCareGroupSchema>
export type UpdateCareGroupInput = z.infer<typeof updateCareGroupSchema>
export type SetDescriptionInput = z.infer<typeof setDescriptionSchema>
export type SetJobdeskInput = z.infer<typeof setJobdeskSchema>
export type AssignLeaderInput = z.infer<typeof assignLeaderSchema>
export type AssignCoachInput = z.infer<typeof assignCoachSchema>
export type AddMemberInput = z.infer<typeof addMemberSchema>
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>
export type MoveMemberInput = z.infer<typeof moveMemberSchema>
export type MeetingInput = z.infer<typeof meetingSchema>
export type AttendanceInput = z.infer<typeof attendanceSchema>
export type ActivityPhotoInput = z.infer<typeof activityPhotoSchema>
