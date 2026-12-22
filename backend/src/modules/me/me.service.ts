import type { AuthUser } from '../../types/fastify.js'
import { prisma } from '../../infra/prisma.js'
import { clock } from '../../lib/clock.js'
import { BadRequestError, NotFoundError } from '../../lib/errors.js'
import { parseDateOnly, toDateOnly } from '../../domain/date.js'
import { computeJourneyProgress } from '../../domain/journey.js'
import { GROWTH_MILESTONES, GROWTH_MILESTONE_IDS } from '../../domain/reference-data.js'
import { validateText } from '../../domain/validation.js'
import { meRepository as repo } from './me.repository.js'
import type {
  AddInvitationInput,
  AddOtherTrainingInput,
  SetGrowthDateInput,
} from './me.schemas.js'

function toOtherTrainingDto(row: { id: string; name: string; date: Date | null }) {
  return { id: row.id, name: row.name, date: row.date ? toDateOnly(row.date) : null }
}

function toInvitationDto(row: { id: string; memberId: string; careGroupId: string | null; invitedName: string; date: Date }) {
  return {
    id: row.id,
    memberId: row.memberId,
    careGroupId: row.careGroupId,
    invitedName: row.invitedName,
    date: toDateOnly(row.date),
  }
}

export const meService = {
  async journey(authUser: AuthUser) {
    const today = clock.today()
    const [member, readingRows, invitationRows, group] = await Promise.all([
      authUser.memberId ? repo.findMemberById(prisma, authUser.memberId) : Promise.resolve(null),
      repo.findReadingDates(prisma, authUser.id),
      authUser.memberId ? repo.findInvitationDates(prisma, authUser.memberId) : Promise.resolve([]),
      authUser.careGroupId ? repo.findCareGroupMeetings(prisma, authUser.careGroupId) : Promise.resolve(null),
    ])

    const meetings = (group?.meetings ?? []).map((meeting) => {
      const attendance: Record<string, boolean> = {}
      for (const row of meeting.attendances) attendance[row.memberId] = row.present
      return { date: toDateOnly(meeting.date), attendance }
    })

    return computeJourneyProgress({
      meetings,
      memberId: authUser.memberId,
      memberRole: member?.role ?? null,
      readingDates: readingRows.map((r) => toDateOnly(r.date)),
      invitationDates: invitationRows.map((r) => toDateOnly(r.date)),
      todayStr: today,
    })
  },

  async growth(authUser: AuthUser) {
    const [rows, trainings] = await Promise.all([
      repo.findGrowthDates(prisma, authUser.id),
      repo.findOtherTrainings(prisma, authUser.id),
    ])
    const growthDates: Record<string, string | null> = Object.fromEntries(GROWTH_MILESTONE_IDS.map((id) => [id, null]))
    for (const row of rows) {
      if (row.date) growthDates[row.milestoneId] = toDateOnly(row.date)
    }
    return {
      milestones: GROWTH_MILESTONES,
      growthDates,
      otherTrainings: trainings.map(toOtherTrainingDto),
    }
  },

  async setGrowthDate(authUser: AuthUser, milestoneId: string, input: SetGrowthDateInput) {
    if (!(GROWTH_MILESTONE_IDS as readonly string[]).includes(milestoneId)) {
      throw new BadRequestError('Milestone tidak dikenal.', 'VALIDATION_ERROR')
    }
    const date = input.date ? parseDateOnly(input.date) : null
    const row = await repo.upsertGrowthDate(prisma, authUser.id, milestoneId, date)
    return { milestoneId: row.milestoneId, date: row.date ? toDateOnly(row.date) : null }
  },

  async addOtherTraining(authUser: AuthUser, input: AddOtherTrainingInput) {
    const nameCheck = validateText(input.name, 'Nama pelatihan', 160)
    if (!nameCheck.ok) throw new BadRequestError(nameCheck.error, 'VALIDATION_ERROR')
    const row = await repo.createOtherTraining(prisma, {
      userId: authUser.id,
      name: nameCheck.value,
      date: input.date ? parseDateOnly(input.date) : null,
    })
    return toOtherTrainingDto(row)
  },

  async removeOtherTraining(authUser: AuthUser, id: string) {
    const row = await repo.findOtherTraining(prisma, id, authUser.id)
    if (!row) throw new NotFoundError('Pelatihan tidak ditemukan.', 'TRAINING_NOT_FOUND')
    await repo.deleteOtherTraining(prisma, id)
    return { ok: true }
  },

  async invitations(authUser: AuthUser) {
    if (!authUser.memberId) return []
    const rows = await repo.findInvitations(prisma, authUser.memberId)
    return rows.map(toInvitationDto)
  },

  async addInvitation(authUser: AuthUser, input: AddInvitationInput) {
    if (!authUser.memberId) {
      throw new BadRequestError('Catatan ajakan hanya tersedia untuk anggota Care Group.', 'NO_MEMBER')
    }
    const nameCheck = validateText(input.invitedName, 'Nama orang yang diajak', 120)
    if (!nameCheck.ok) throw new BadRequestError(nameCheck.error, 'VALIDATION_ERROR')
    const row = await repo.createInvitation(prisma, {
      memberId: authUser.memberId,
      careGroupId: authUser.careGroupId,
      invitedName: nameCheck.value,
      date: parseDateOnly(clock.today()),
    })
    return toInvitationDto(row)
  },
}
