import { z } from 'zod'

const categorySchema = z.enum([
  'Komunitas Persekutuan',
  'Komunitas Kegiatan',
  'Komunitas Badan Pelayanan',
  'Komunitas Lainnya',
])

const memberRoleSchema = z.enum([
  'Anggota Baru',
  'Anggota',
  'Pengurus CG',
  'Calon Leader',
  'Kandidat Leader',
  'Leader',
])

export const capacitySchema = z.object({
  color: z.enum(['coklat', 'merah', 'good']),
  label: z.string(),
})

export const attendanceStatusSchema = z.object({
  pct: z.number(),
  color: z.enum(['coklat', 'hijaumuda', 'good']),
})

export const memberSchema = z.object({
  id: z.string(),
  name: z.string(),
  initials: z.string(),
  role: memberRoleSchema,
  birthDate: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  university: z.string().nullable().optional(),
})

export const meetingSchema = z.object({
  id: z.string(),
  date: z.string(),
  topic: z.string(),
  description: z.string().nullable().optional(),
  attendance: z.record(z.string(), z.boolean()),
  attendanceNotes: z.record(z.string(), z.string()).default({}),
  locked: z.boolean(),
})

export const activityPhotoSchema = z.object({
  id: z.string(),
  caption: z.string(),
  url: z.string().nullable().optional(),
  date: z.string(),
})

export const careGroupSummarySchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  quote: z.string(),
  description: z.string(),
  category: categorySchema,
  leaderId: z.string().nullable(),
  leaderName: z.string(),
  coachId: z.string().nullable(),
  coachName: z.string(),
  meetingDay: z.string(),
  meetingTime: z.string(),
  meetingLocation: z.string(),
  frequency: z.string(),
  memberCount: z.number().int(),
  capacity: capacitySchema,
})

export const careGroupDetailSchema = careGroupSummarySchema.extend({
  pengurusJobdesk: z.array(z.string()).default([]),
  members: z.array(memberSchema),
  meetings: z.array(meetingSchema),
  activityPhotos: z.array(activityPhotoSchema),
  avgAttendance: attendanceStatusSchema.nullable(),
})

export const careGroupDirectoryItemSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  category: categorySchema,
  leaderName: z.string(),
  coachName: z.string(),
  memberCount: z.number().int(),
  capacity: capacitySchema,
})

const tierCoverageSchema = z.object({
  eligible: z.number().int(),
  atLeastOne: z.number().int(),
  counts: z.record(z.string(), z.number().int()),
})

export const careGroupStatisticsSchema = z.object({
  groups: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      memberCount: z.number().int(),
      averageAttendancePct: z.number().nullable(),
    }),
  ),
  totalMembers: z.number().int(),
  avgAttendancePct: z.number().nullable(),
  perGroupAttendance: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      pct: z.number().nullable(),
    }),
  ),
  bertumbuh: tierCoverageSchema,
  beranting: tierCoverageSchema,
  berakar: tierCoverageSchema,
  membersWithAccount: z.number().int(),
})

export const attendanceUpdateRequestSchema = z
  .object({
    present: z.boolean().optional(),
    note: z.string().trim().max(200, 'Keterangan maksimal 200 karakter.').nullable().optional(),
  })
  .refine((value) => value.present !== undefined || value.note !== undefined, {
    message: 'Isi minimal salah satu dari present atau note.',
  })

export const attendanceUpdateResultSchema = z.object({
  meetingId: z.string(),
  memberId: z.string(),
  present: z.boolean(),
  note: z.string().nullable(),
  updatedAt: z.string(),
  journeyStageId: z.string().optional(),
})

export const meetingRequestSchema = z.object({
  date: z.string().min(1, 'Tanggal wajib diisi.'),
  topic: z.string().trim().min(1, 'Topik wajib diisi.').max(120),
  description: z.string().trim().max(1000).nullable().optional(),
})

export const setDescriptionRequestSchema = z.object({
  description: z.string().trim().max(1000, 'Deskripsi maksimal 1000 karakter.'),
})

export const setJobdeskRequestSchema = z.object({
  items: z
    .array(z.string().trim().min(1, 'Butir jobdesk tidak boleh kosong.').max(200))
    .max(30, 'Maksimal 30 butir jobdesk.'),
})

export const jobdeskResultSchema = z.object({
  pengurusJobdesk: z.array(z.string()),
})

export const addMemberRequestSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120),
  phone: z.string().trim().max(32).nullable().optional(),
  address: z.string().trim().max(200).nullable().optional(),
  university: z.string().trim().max(100).nullable().optional(),
  birthDate: z.string().trim().max(5).nullable().optional(),
})

export const createCareGroupRequestSchema = z.object({
  name: z.string().trim().min(2, 'Nama Care Group minimal 2 karakter.').max(160).optional(),
  category: categorySchema,
  leaderName: z.string().trim().min(2, 'Nama Ketua Komsel minimal 2 karakter.').max(80),
  meetingDay: z.string().trim().max(20).optional().default(''),
  meetingTime: z.string().trim().max(10).optional().default(''),
  meetingLocation: z.string().trim().max(255).optional().default(''),
  frequency: z.string().trim().max(64).optional().default(''),
})

export const assignLeaderRequestSchema = z.object({ memberId: z.string().min(1) })
export const assignCoachRequestSchema = z.object({ coachId: z.string().min(1).nullable() })
export const moveMemberRequestSchema = z.object({ toGroupId: z.string().min(1, 'Pilih Care Group tujuan.') })

export const promoteMemberResultSchema = z.object({
  member: memberSchema,
  newRole: memberRoleSchema,
  grant: z
    .object({
      alreadyHadAccount: z.boolean(),
      password: z.string().nullable(),
    })
    .nullable(),
})

export type CareGroupSummaryDto = z.infer<typeof careGroupSummarySchema>
export type CareGroupDetailDto = z.infer<typeof careGroupDetailSchema>
export type CareGroupDirectoryItemDto = z.infer<typeof careGroupDirectoryItemSchema>
export type CareGroupStatisticsDto = z.infer<typeof careGroupStatisticsSchema>
