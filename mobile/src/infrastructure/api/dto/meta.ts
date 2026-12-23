import { z } from 'zod'

const roleStageIdSchema = z.enum(['member', 'aktif', 'melayani', 'calon', 'kandidat', 'leader'])
const memberRoleSchema = z.enum([
  'Anggota Baru',
  'Anggota',
  'Pengurus CG',
  'Calon Leader',
  'Kandidat Leader',
  'Leader',
])
const careGroupCategorySchema = z.enum([
  'Komunitas Persekutuan',
  'Komunitas Kegiatan',
  'Komunitas Badan Pelayanan',
  'Komunitas Lainnya',
])
const tierColorSchema = z.enum(['hijau', 'kuning', 'merah', 'coklat'])
const tierSchema = z.object({
  id: z.string(),
  label: z.string(),
  color: tierColorSchema,
  windowDays: z.number().int(),
  threshold: z.number().int(),
})
const milestoneIdSchema = z.enum(['first', 'second', 'third', 'cgLeader', 'cgCoach'])
const milestoneSchema = z.object({ id: milestoneIdSchema, label: z.string() })
const sdaRoleSchema = z.object({
  id: z.enum(['greeter', 'catcher', 'caregroup', 'leader', 'pengurus', 'coach', 'shepherd']),
  name: z.string(),
  color: z.enum(['brand', 'good', 'ink', 'warn']),
  desc: z.string(),
})

export const appMetaSchema = z.object({
  today: z.string(),
  roleLabels: z.object({
    jemaat: z.string(),
    admin: z.string(),
    coach: z.string(),
    super_admin: z.string(),
  }),
  journeyStages: z.array(z.object({ id: z.string(), label: z.string() })),
  membershipAttendanceThreshold: z.number().int(),
  growthMilestones: z.array(milestoneSchema),
  careGroupCategories: z.array(careGroupCategorySchema),
  careGroupCategoryCodes: z.object({
    'Komunitas Persekutuan': z.string(),
    'Komunitas Kegiatan': z.string(),
    'Komunitas Badan Pelayanan': z.string(),
    'Komunitas Lainnya': z.string(),
  }),
  cgMinMembers: z.number().int(),
  cgMaxMembers: z.number().int(),
  cgGeneralInfo: z.object({
    definition: z.string(),
    capacityRule: z.string(),
    namingRule: z.string(),
    registrationSteps: z.array(z.string()),
    trainingScheduleNote: z.string(),
  }),
  cgRoleJobdesk: z.array(z.object({ role: z.string(), desc: z.string() })),
  defaultPengurusJobdesk: z.array(z.string()),
  memberRoles: z.array(memberRoleSchema),
  cgGrowthTiers: z.array(tierSchema),
  invitationTiers: z.array(tierSchema),
  readingTiers: z.array(tierSchema),
  roleProgressionStages: z.array(z.object({ id: roleStageIdSchema, label: z.string() })),
  cgRoleToStageId: z.object({
    'Anggota Baru': roleStageIdSchema,
    Anggota: roleStageIdSchema,
    'Pengurus CG': roleStageIdSchema,
    'Calon Leader': roleStageIdSchema,
    'Kandidat Leader': roleStageIdSchema,
    Leader: roleStageIdSchema,
  }),
  faithfulJourneys: z.array(
    z.object({
      id: z.enum(['rooted', 'branching', 'growing', 'fruitful']),
      emoji: z.string(),
      name: z.string(),
      en: z.string(),
      kesan: z.string(),
      source: z.string(),
    }),
  ),
  sdaRoles: z.array(sdaRoleSchema),
  pelayananRoles: z.array(sdaRoleSchema),
  presensiPelayananGroups: z.array(z.object({ group: z.string(), items: z.array(z.string()) })),
  presensiPelayananList: z.array(z.string()),
  eventCategories: z.array(z.enum(['Ibadah', 'Care Group', 'Coaching', 'Training', 'Acara Khusus'])),
  prayerCategories: z.array(z.enum(['Kesehatan', 'Keluarga', 'Pekerjaan', 'Syukur', 'Lainnya'])),
  churchContacts: z.array(z.object({ name: z.string(), role: z.string(), phone: z.string() })),
})

export type AppMetaDto = z.infer<typeof appMetaSchema>
