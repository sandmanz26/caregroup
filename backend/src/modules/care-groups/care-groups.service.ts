import type { Prisma } from '@prisma/client'
import type { AuthUser } from '../../types/fastify.js'
import { prisma, type DbClient } from '../../infra/prisma.js'
import { clock } from '../../lib/clock.js'
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../lib/errors.js'
import { generateTemporaryPassword, hashPassword } from '../../lib/password.js'
import { parseDateOnly, toDateOnly, isPastMeeting, isAttendanceLocked } from '../../domain/date.js'
import {
  CARE_GROUP_CATEGORY_CODES,
  CG_GROWTH_TIERS,
  DEFAULT_PENGURUS_JOBDESK,
  INVITATION_TIERS,
  MEMBERSHIP_ATTENDANCE_THRESHOLD,
  READING_TIERS,
} from '../../domain/reference-data.js'
import {
  averageAttendancePct,
  hadirCount,
} from '../../domain/attendance.js'
import { nextPromotionRole } from '../../domain/promotion.js'
import { summarizeTierCoverage } from '../../domain/tiers.js'
import {
  cleanText,
  clampText,
  initialsOf,
  LIMITS,
  validateBirthDate,
  validateName,
  validatePhone,
} from '../../domain/validation.js'
import { moveMemberTx } from './move-member.js'
import {
  normalizeJobdesk,
  toActivityPhotoDto,
  toCareGroupDetail,
  toCareGroupSummary,
  toDirectoryItem,
  toMeetingDto,
  toMemberDto,
} from './care-groups.presenter.js'
import { careGroupsRepository as repo } from './care-groups.repository.js'
import type {
  ActivityPhotoInput,
  AddMemberInput,
  AssignCoachInput,
  AssignLeaderInput,
  AttendanceInput,
  CreateCareGroupInput,
  MeetingInput,
  MoveMemberInput,
  SetDescriptionInput,
  SetJobdeskInput,
  UpdateCareGroupInput,
  UpdateMemberInput,
} from './care-groups.schemas.js'

/** Leader of the group or Super Admin may manage a Care Group. */
function assertCanManage(authUser: AuthUser, groupId: string): void {
  if (authUser.role === 'super_admin') return
  if (authUser.role === 'admin' && authUser.careGroupId === groupId) return
  throw new ForbiddenError('Hanya Leader Care Group ini atau Super Admin yang dapat melakukan tindakan ini.', 'FORBIDDEN')
}

function assertCanView(authUser: AuthUser, group: { id: string; coachId: string | null }): void {
  if (authUser.role === 'super_admin') return
  if (authUser.role === 'coach') {
    if (group.coachId === authUser.id) return
  } else if (authUser.careGroupId === group.id) {
    return
  }
  throw new ForbiddenError('Kamu tidak punya akses ke Care Group ini.', 'FORBIDDEN')
}

async function nextGroupCode(db: DbClient, category: string, excludeId?: string): Promise<string> {
  const prefix = CARE_GROUP_CATEGORY_CODES[category]
  if (!prefix) throw new BadRequestError('Kategori Care Group tidak dikenal.', 'VALIDATION_ERROR')
  const existing = await repo.findCodePrefixes(db, prefix, excludeId)
  let max = 0
  for (const row of existing) {
    const suffix = Number(row.code.slice(prefix.length))
    if (Number.isFinite(suffix) && suffix > max) max = suffix
  }
  return `${prefix}${String(max + 1).padStart(2, '0')}`
}

function attendanceMap(rows: { memberId: string; present: boolean }[]): Record<string, boolean> {
  const map: Record<string, boolean> = {}
  for (const row of rows) map[row.memberId] = row.present
  return map
}

export const careGroupsService = {
  async directory() {
    const groups = await repo.findDirectory(prisma)
    return groups.map(toDirectoryItem)
  },

  async listAccessible(authUser: AuthUser) {
    const groups = await repo.findAccessible(prisma, authUser)
    return groups.map(toCareGroupSummary)
  },

  async detail(authUser: AuthUser, groupId: string) {
    const group = await repo.findDetailById(prisma, groupId)
    if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
    assertCanView(authUser, group)
    return toCareGroupDetail(group, authUser.role, clock.today())
  },

  async create(authUser: AuthUser, input: CreateCareGroupInput) {
    const leaderNameCheck = validateName(input.leaderName)
    if (!leaderNameCheck.ok) throw new BadRequestError(leaderNameCheck.error, 'VALIDATION_ERROR')
    const leaderName = leaderNameCheck.value
    const name = cleanText(input.name) || `Care Group "${leaderName}"`

    return prisma.$transaction(async (tx) => {
      const code = await nextGroupCode(tx, input.category)
      const group = await repo.createCareGroup(tx, {
        code,
        name: clampText(name, 160),
        quote: '',
        description: '',
        category: input.category,
        coachId: null,
        meetingDay: clampText(input.meetingDay, 20),
        meetingTime: clampText(input.meetingTime, 10),
        meetingLocation: clampText(input.meetingLocation, 255),
        frequency: clampText(input.frequency, 64),
        pengurusJobdesk: [...DEFAULT_PENGURUS_JOBDESK],
      })
      const leader = await repo.createMember(tx, {
        careGroupId: group.id,
        name: leaderName,
        initials: initialsOf(leaderName),
        role: 'Leader',
      })
      await repo.updateCareGroup(tx, group.id, { leaderMemberId: leader.id })
      const detail = await repo.findDetailById(tx, group.id)
      if (!detail) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
      return toCareGroupDetail(detail, authUser.role, clock.today())
    })
  },

  async update(authUser: AuthUser, groupId: string, input: UpdateCareGroupInput) {
    const current = await repo.findDetailById(prisma, groupId)
    if (!current) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')

    return prisma.$transaction(async (tx) => {
      const data: Prisma.CareGroupUncheckedUpdateInput = {}
      if (input.name !== undefined) data.name = clampText(input.name, 160)
      if (input.quote !== undefined) data.quote = input.quote === null ? null : clampText(input.quote, 500)
      if (input.description !== undefined) data.description = input.description === null ? null : clampText(input.description, LIMITS.description)
      if (input.meetingDay !== undefined) data.meetingDay = clampText(input.meetingDay, 20)
      if (input.meetingTime !== undefined) data.meetingTime = clampText(input.meetingTime, 10)
      if (input.meetingLocation !== undefined) data.meetingLocation = clampText(input.meetingLocation, 255)
      if (input.frequency !== undefined) data.frequency = clampText(input.frequency, 64)
      if (input.category !== undefined && input.category !== current.category) {
        data.category = input.category
        data.code = await nextGroupCode(tx, input.category, groupId)
      }
      const updated = await repo.updateCareGroup(tx, groupId, data)
      return toCareGroupDetail(updated, authUser.role, clock.today())
    })
  },

  async setDescription(authUser: AuthUser, groupId: string, input: SetDescriptionInput) {
    assertCanManage(authUser, groupId)
    const group = await repo.findDetailById(prisma, groupId)
    if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
    const updated = await repo.updateCareGroup(prisma, groupId, { description: clampText(input.description, LIMITS.description) })
    return toCareGroupDetail(updated, authUser.role, clock.today())
  },

  async setJobdesk(authUser: AuthUser, groupId: string, input: SetJobdeskInput) {
    assertCanManage(authUser, groupId)
    const group = await repo.findDetailById(prisma, groupId)
    if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
    const items = input.items.map((item) => clampText(item, LIMITS.shortText)).filter(Boolean)
    const updated = await repo.updateCareGroup(prisma, groupId, { pengurusJobdesk: items })
    return {
      pengurusJobdesk: normalizeJobdesk(updated.pengurusJobdesk),
    }
  },

  async assignLeader(authUser: AuthUser, groupId: string, input: AssignLeaderInput) {
    const group = await repo.findDetailById(prisma, groupId)
    if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
    const member = group.members.find((m) => m.id === input.memberId)
    if (!member) throw new NotFoundError('Anggota tidak ditemukan di Care Group ini.', 'MEMBER_NOT_FOUND')

    const updated = await prisma.$transaction(async (tx) => {
      await repo.updateMembersRole(tx, groupId, { fromRole: 'Leader', toRole: 'Anggota', exceptMemberId: input.memberId })
      await repo.updateMember(tx, input.memberId, { role: 'Leader' })
      return repo.updateCareGroup(tx, groupId, { leaderMemberId: input.memberId })
    })
    return toCareGroupDetail(updated, authUser.role, clock.today())
  },

  async assignCoach(authUser: AuthUser, groupId: string, input: AssignCoachInput) {
    const group = await repo.findSummaryById(prisma, groupId)
    if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
    let coachId: string | null = null
    if (input.coachId) {
      const coach = await repo.findUserById(prisma, input.coachId)
      if (!coach || coach.role !== 'coach') {
        throw new BadRequestError('Akun Coach tidak ditemukan.', 'VALIDATION_ERROR')
      }
      coachId = coach.id
    }
    const updated = await repo.updateCareGroup(prisma, groupId, { coachId })
    return toCareGroupDetail(updated, authUser.role, clock.today())
  },

  async addMember(authUser: AuthUser, groupId: string, input: AddMemberInput) {
    assertCanManage(authUser, groupId)
    const nameCheck = validateName(input.name)
    if (!nameCheck.ok) throw new BadRequestError(nameCheck.error, 'VALIDATION_ERROR')
    const name = clampText(nameCheck.value, 120)

    let phone: string | null = null
    if (input.phone) {
      const phoneCheck = validatePhone(input.phone)
      if (!phoneCheck.ok) throw new BadRequestError(phoneCheck.error, 'VALIDATION_ERROR')
      phone = phoneCheck.value
    }
    const birth = validateBirthDate(input.birthDate)
    if (!birth.ok) throw new BadRequestError(birth.error, 'VALIDATION_ERROR')

    const group = await repo.findSummaryById(prisma, groupId)
    if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')

    const member = await repo.createMember(prisma, {
      careGroupId: groupId,
      name,
      initials: initialsOf(name),
      role: 'Anggota Baru',
      phone,
      address: input.address ? clampText(input.address, LIMITS.address) : null,
      university: input.university ? clampText(input.university, LIMITS.university) : null,
      birthDate: birth.value,
    })
    return toMemberDto(member, { includeContact: true })
  },

  async updateMember(authUser: AuthUser, groupId: string, memberId: string, input: UpdateMemberInput) {
    assertCanManage(authUser, groupId)
    const member = await repo.findMemberInGroup(prisma, groupId, memberId)
    if (!member) throw new NotFoundError('Anggota tidak ditemukan di Care Group ini.', 'MEMBER_NOT_FOUND')

    const data: Prisma.MemberUncheckedUpdateInput = {}
    if (input.name !== undefined) {
      const nameCheck = validateName(input.name)
      if (!nameCheck.ok) throw new BadRequestError(nameCheck.error, 'VALIDATION_ERROR')
      data.name = clampText(nameCheck.value, 120)
      data.initials = initialsOf(nameCheck.value)
    }
    if (input.phone !== undefined) {
      if (input.phone === null || input.phone === '') data.phone = null
      else {
        const phoneCheck = validatePhone(input.phone)
        if (!phoneCheck.ok) throw new BadRequestError(phoneCheck.error, 'VALIDATION_ERROR')
        data.phone = phoneCheck.value
      }
    }
    if (input.address !== undefined) data.address = input.address === null ? null : clampText(input.address, LIMITS.address) || null
    if (input.university !== undefined) data.university = input.university === null ? null : clampText(input.university, LIMITS.university) || null
    if (input.birthDate !== undefined) {
      const birth = validateBirthDate(input.birthDate)
      if (!birth.ok) throw new BadRequestError(birth.error, 'VALIDATION_ERROR')
      data.birthDate = birth.value
    }

    const updated = await prisma.$transaction(async (tx) => {
      const member = await repo.updateMember(tx, memberId, data)
      if (typeof data.name === 'string' && typeof data.initials === 'string') {
        await repo.updateUsersNameByMemberId(tx, memberId, data.name, data.initials)
      }
      return member
    })
    return toMemberDto(updated, { includeContact: true })
  },

  async promoteMember(authUser: AuthUser, groupId: string, memberId: string) {
    assertCanManage(authUser, groupId)

    return prisma.$transaction(async (tx) => {
      const group = await repo.findDetailById(tx, groupId)
      if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
      const member = group.members.find((m) => m.id === memberId)
      if (!member) throw new NotFoundError('Anggota tidak ditemukan di Care Group ini.', 'MEMBER_NOT_FOUND')

      const nextRole = nextPromotionRole(member.role)
      if (!nextRole) {
        throw new BadRequestError(
          `${member.name} sudah berada di tahap tertinggi yang bisa dinaikkan lewat panel ini.`,
          'PROMOTION_LIMIT',
        )
      }

      let grant: { alreadyHadAccount: boolean; password: string | null } | null = null
      if (nextRole === 'Kandidat Leader') {
        const existingAccount = await repo.findUserByMemberId(tx, memberId)
        if (existingAccount) {
          if (existingAccount.role !== 'admin' && existingAccount.role !== 'super_admin') {
            await repo.updateUser(tx, existingAccount.id, {
              role: 'admin',
              careGroupId: groupId,
              journeyStageId: 'leader',
            })
          }
          grant = { alreadyHadAccount: true, password: null }
        } else {
          if (!member.phone) {
            throw new BadRequestError(
              'Isi dulu Nomor HP anggota ini (di tab Peserta Komsel) sebelum menaikkan ke Kandidat Leader — dipakai untuk akun login barunya.',
              'MISSING_PHONE',
            )
          }
          const phoneCheck = validatePhone(member.phone)
          if (!phoneCheck.ok) throw new BadRequestError(phoneCheck.error, 'VALIDATION_ERROR')
          const phone = phoneCheck.value
          const phoneTaken = await repo.findUserByPhone(tx, phone)
          if (phoneTaken) {
            throw new ConflictError('Nomor HP anggota ini sudah dipakai akun lain. Perbarui datanya dulu.', 'PHONE_REGISTERED')
          }
          const password = generateTemporaryPassword()
          const passwordHash = await hashPassword(password)
          await repo.createUser(tx, {
            name: member.name,
            initials: member.initials,
            phone,
            passwordHash,
            role: 'admin',
            journeyStageId: 'leader',
            careGroupId: groupId,
            memberId: member.id,
          })
          grant = { alreadyHadAccount: false, password }
        }
      }

      const updatedMember = await repo.updateMember(tx, memberId, { role: nextRole })
      return {
        member: toMemberDto(updatedMember, { includeContact: authUser.role === 'admin' || authUser.role === 'super_admin' }),
        newRole: nextRole,
        grant,
      }
    })
  },

  async moveMember(authUser: AuthUser, groupId: string, memberId: string, input: MoveMemberInput) {
    const moved = await prisma.$transaction((tx) =>
      moveMemberTx(tx, { memberId, fromGroupId: groupId, toGroupId: input.toGroupId }),
    )
    return toMemberDto(moved, { includeContact: authUser.role === 'super_admin' })
  },

  async addMeeting(authUser: AuthUser, groupId: string, input: MeetingInput) {
    assertCanManage(authUser, groupId)
    const group = await repo.findSummaryById(prisma, groupId)
    if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')

    const date = parseDateOnly(input.date)
    const topic = clampText(input.topic, LIMITS.topic)
    if (!topic) throw new BadRequestError('Topik wajib diisi.', 'VALIDATION_ERROR')
    const description = input.description ? clampText(input.description, LIMITS.description, { multiline: true }) : ''

    const meeting = await prisma.$transaction(async (tx) => {
      const created = await repo.createMeeting(tx, {
        careGroupId: groupId,
        date,
        topic,
        description,
      })
      await repo.createEvent(tx, {
        date,
        time: group.meetingTime,
        title: `Pertemuan ${group.name}`,
        category: 'Care Group',
        location: group.meetingLocation,
        meetingId: created.id,
        createdById: authUser.id,
      })
      return created
    })
    return toMeetingDto(meeting, clock.today())
  },

  async updateMeeting(authUser: AuthUser, groupId: string, meetingId: string, input: MeetingInput) {
    assertCanManage(authUser, groupId)
    const meeting = await repo.findMeetingById(prisma, meetingId)
    if (!meeting || meeting.careGroupId !== groupId) {
      throw new NotFoundError('Pertemuan tidak ditemukan di Care Group ini.', 'MEETING_NOT_FOUND')
    }
    const group = await repo.findSummaryById(prisma, groupId)
    if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')

    const today = clock.today()
    if (isPastMeeting(toDateOnly(meeting.date), today)) {
      throw new ConflictError('Pertemuan yang sudah berlalu tidak dapat diedit.', 'MEETING_PAST')
    }
    if (isPastMeeting(input.date, today)) {
      throw new BadRequestError('Tanggal pertemuan baru tidak boleh sudah berlalu.', 'VALIDATION_ERROR')
    }

    const topic = clampText(input.topic, LIMITS.topic)
    if (!topic) throw new BadRequestError('Topik wajib diisi.', 'VALIDATION_ERROR')
    const description = input.description ? clampText(input.description, LIMITS.description, { multiline: true }) : ''
    const date = parseDateOnly(input.date)

    const updated = await prisma.$transaction(async (tx) => {
      const next = await repo.updateMeeting(tx, meetingId, { date, topic, description })
      if (meeting.event) {
        await repo.updateEvent(tx, meeting.event.id, {
          date,
          time: group.meetingTime,
          title: `Pertemuan ${group.name}`,
          location: group.meetingLocation,
        })
      }
      return next
    })
    return toMeetingDto(updated, today)
  },

  async updateAttendance(
    authUser: AuthUser,
    groupId: string,
    meetingId: string,
    memberId: string,
    input: AttendanceInput,
  ) {
    assertCanManage(authUser, groupId)
    const meeting = await repo.findMeetingById(prisma, meetingId)
    if (!meeting || meeting.careGroupId !== groupId) {
      throw new NotFoundError('Pertemuan tidak ditemukan di Care Group ini.', 'MEETING_NOT_FOUND')
    }
    const member = await repo.findMemberInGroup(prisma, groupId, memberId)
    if (!member) throw new NotFoundError('Anggota tidak ditemukan di Care Group ini.', 'MEMBER_NOT_FOUND')

    const today = clock.today()
    if (isAttendanceLocked(toDateOnly(meeting.date), today)) {
      throw new ConflictError('Kehadiran pertemuan ini sudah terkunci (lebih dari 14 hari).', 'ATTENDANCE_LOCKED')
    }

    const data: { present?: boolean; note?: string | null } = {}
    if (input.present !== undefined) data.present = input.present
    if (input.note !== undefined) {
      data.note = input.note === null ? null : clampText(input.note, LIMITS.note)
    }

    return prisma.$transaction(async (tx) => {
      const row = await repo.upsertAttendance(tx, meetingId, memberId, data)

      // Graduation rule (prd.md Decision #5): once a member has attended at least
      // MEMBERSHIP_ATTENDANCE_THRESHOLD past meetings, a linked account still below
      // "Member Care Group" advances to that stage automatically (never demoted here).
      const pastDates = await repo.findAttendanceDatesForMember(tx, groupId, memberId)
      const totalHadir = pastDates.filter((m) => isPastMeeting(toDateOnly(m.date), today)).length
      let journeyStageId: string | null = null
      if (totalHadir >= MEMBERSHIP_ATTENDANCE_THRESHOLD) {
        const linkedUser = await repo.findUserByMemberId(tx, memberId)
        if (
          linkedUser &&
          (linkedUser.journeyStageId === 'newcomer' ||
            linkedUser.journeyStageId === 'first' ||
            linkedUser.journeyStageId === 'second')
        ) {
          const updatedUser = await repo.updateUser(tx, linkedUser.id, { journeyStageId: 'active' })
          journeyStageId = updatedUser.journeyStageId
        }
      }

      return {
        meetingId,
        memberId,
        present: row.present,
        note: row.note,
        updatedAt: row.updatedAt.toISOString(),
        ...(journeyStageId ? { journeyStageId } : {}),
      }
    })
  },

  async addActivityPhoto(authUser: AuthUser, groupId: string, input: ActivityPhotoInput) {
    assertCanManage(authUser, groupId)
    const group = await repo.findSummaryById(prisma, groupId)
    if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
    const photo = await repo.createActivityPhoto(prisma, {
      careGroupId: groupId,
      caption: clampText(input.caption, 255),
      url: input.url ? clampText(input.url, 500) : null,
      date: parseDateOnly(input.date),
    })
    return toActivityPhotoDto(photo)
  },

  /** Statistics for the caller's scope: Leader → own CG, Coach → coached CGs, Super Admin → all. */
  async statistics(authUser: AuthUser) {
    const today = clock.today()
    const where: Prisma.CareGroupWhereInput =
      authUser.role === 'super_admin'
        ? {}
        : authUser.role === 'coach'
          ? { coachId: authUser.id }
          : { id: authUser.careGroupId ?? '__none__' }

    const groups = await repo.findManyDetails(prisma, where)
    const allMembers = groups.flatMap((group) =>
      group.members.map((member) => ({ ...member, groupId: group.id, groupName: group.name })),
    )
    const memberIds = allMembers.map((m) => m.id)
    const [users, invitations] = await Promise.all([
      memberIds.length ? repo.findUsersByMemberIds(prisma, memberIds) : Promise.resolve([]),
      memberIds.length ? repo.findInvitationsForMembers(prisma, memberIds) : Promise.resolve([]),
    ])
    const userIds = users.map((u) => u.id)
    const readingCheckins = userIds.length
      ? await repo.findReadingCheckinsForUsers(prisma, userIds)
      : []

    const userByMember = new Map(users.map((u) => [u.memberId ?? '', u.id]))
    const readingByUser = new Map<string, string[]>()
    for (const checkin of readingCheckins) {
      const date = toDateOnly(checkin.date)
      const list = readingByUser.get(checkin.userId) ?? []
      list.push(date)
      readingByUser.set(checkin.userId, list)
    }
    const invitationByMember = new Map<string, string[]>()
    for (const invitation of invitations) {
      const date = toDateOnly(invitation.date)
      const list = invitationByMember.get(invitation.memberId) ?? []
      list.push(date)
      invitationByMember.set(invitation.memberId, list)
    }

    const meetingsByMember = new Map<string, string[]>()
    for (const group of groups) {
      for (const meeting of group.meetings) {
        const date = toDateOnly(meeting.date)
        for (const row of meeting.attendances) {
          if (!row.present) continue
          const list = meetingsByMember.get(row.memberId) ?? []
          list.push(date)
          meetingsByMember.set(row.memberId, list)
        }
      }
    }

    const perGroup = groups.map((group) => {
      const meetings = group.meetings.map((meeting) => ({
        date: toDateOnly(meeting.date),
        attendance: attendanceMap(meeting.attendances),
      }))
      return {
        id: group.id,
        name: group.name,
        memberCount: group.members.length,
        averageAttendancePct: averageAttendancePct({ meetings, memberCount: group.members.length }, today),
      }
    })

    let slots = 0
    let present = 0
    for (const group of groups) {
      for (const meeting of group.meetings) {
        if (!isPastMeeting(toDateOnly(meeting.date), today)) continue
        slots += group.members.length
        present += hadirCount(attendanceMap(meeting.attendances))
      }
    }

    const bertumbuh = summarizeTierCoverage(allMembers, CG_GROWTH_TIERS, (m) => meetingsByMember.get(m.id) ?? [], today)
    const beranting = summarizeTierCoverage(allMembers, INVITATION_TIERS, (m) => invitationByMember.get(m.id) ?? [], today)
    const berakar = summarizeTierCoverage(
      allMembers,
      READING_TIERS,
      (m) => {
        const userId = userByMember.get(m.id)
        return userId ? (readingByUser.get(userId) ?? []) : null
      },
      today,
    )

    return {
      groups: perGroup,
      totalMembers: allMembers.length,
      avgAttendancePct: slots > 0 ? Math.round((present / slots) * 100) : null,
      perGroupAttendance: perGroup.map((g) => ({ id: g.id, name: g.name, pct: g.averageAttendancePct })),
      bertumbuh,
      beranting,
      berakar,
      membersWithAccount: allMembers.filter((m) => userByMember.has(m.id)).length,
    }
  },
}
