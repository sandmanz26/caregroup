import type { Role } from '@prisma/client'
import { z } from 'zod'
import type { AuthUser } from '../../types/fastify.js'
import { prisma } from '../../infra/prisma.js'
import { AppError, ForbiddenError, NotFoundError } from '../../lib/errors.js'
import { idSchema } from '../../lib/schemas.js'
import { parse } from '../../lib/zod.js'
import { announcementsService } from '../announcements/announcements.service.js'
import { authService } from '../auth/auth.service.js'
import { careGroupsService } from '../care-groups/care-groups.service.js'
import {
  activityPhotoSchema,
  addMemberSchema,
  assignCoachSchema,
  assignLeaderSchema,
  attendanceSchema,
  createCareGroupSchema,
  meetingSchema,
  moveMemberSchema,
  setDescriptionSchema,
  setJobdeskSchema,
} from '../care-groups/care-groups.schemas.js'
import { eventsService } from '../events/events.service.js'
import { createEventSchema } from '../events/events.schemas.js'
import { materiService } from '../materi/materi.service.js'
import { createMateriSchema } from '../materi/materi.schemas.js'
import { meService } from '../me/me.service.js'
import { addInvitationSchema, addOtherTrainingSchema, setGrowthDateSchema } from '../me/me.schemas.js'
import { metaService } from '../meta/meta.service.js'
import { pelayananService } from '../pelayanan/pelayanan.service.js'
import { createPelayananCheckinSchema } from '../pelayanan/pelayanan.schemas.js'
import { prayersService } from '../prayers/prayers.service.js'
import { createPrayerSchema } from '../prayers/prayers.schemas.js'
import { renunganService } from '../renungan/renungan.service.js'
import { createCommentSchema } from '../renungan/renungan.schemas.js'
import { serviceApplicationsService } from '../service-applications/service-applications.service.js'
import { createServiceApplicationSchema } from '../service-applications/service-applications.schemas.js'
import { transfersService } from '../transfers/transfers.service.js'
import { createTransferRequestSchema, resolveTransferRequestSchema } from '../transfers/transfers.schemas.js'
import { usersService } from '../users/users.service.js'
import { updateMeSchema } from '../users/users.schemas.js'
import { bumpSyncRevision, getSyncRevision } from './sync-revision.js'
import type { SyncEntry, SyncPullQuery, SyncPushInput } from './sync.schemas.js'

export interface SyncAck {
  id: string
  ok: boolean
  retryable?: boolean
  code?: string
  error?: string
  result?: unknown
}

export interface PushResult {
  acks: SyncAck[]
  cursor: string
}

export interface PullResult {
  cursor: string
  changes: { type: 'snapshot'; data: unknown }[]
}

const STAFF_ROLES: readonly Role[] = ['admin', 'coach', 'super_admin']

/** Actions that must stay online because they issue a one-time secret or are public registration. */
const ONLINE_ONLY_ACTIONS = new Set([
  'registerUser',
  'createUser',
  'approvePendingRegistration',
  'promoteMember',
])

function requireRole(user: AuthUser, roles: readonly Role[]): void {
  if (!roles.includes(user.role)) {
    throw new ForbiddenError('Kamu tidak punya akses untuk tindakan ini.', 'FORBIDDEN')
  }
}

function idArg(entries: readonly unknown[], index: number, label: string): string {
  return parse(idSchema, entries[index], `Argumen ${label} tidak valid.`)
}

function optionalDateArg(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null
  return parse(z.string().trim(), value, 'Argumen tanggal tidak valid.')
}

async function applyAction(user: AuthUser, action: string, args: readonly unknown[]): Promise<unknown> {
  if (ONLINE_ONLY_ACTIONS.has(action)) {
    throw new AppError(
      400,
      'SYNC_ACTION_ONLINE_ONLY',
      'Aksi ini harus dilakukan saat online karena membuat kata sandi sementara atau pendaftaran publik.',
    )
  }

  switch (action) {
    case 'rejectPendingRegistration': {
      requireRole(user, ['super_admin'])
      return usersService.rejectPendingRegistration(idArg(args, 0, 'pendingId'))
    }

    case 'checkInPelayanan': {
      const input = parse(createPelayananCheckinSchema, args[0] ?? {})
      return pelayananService.createCheckin(user, input)
    }

    case 'markSaatTeduhDone': {
      const latest = await prisma.renungan.findFirst({ orderBy: { date: 'desc' }, select: { id: true } })
      if (!latest) throw new NotFoundError('Renungan hari ini belum tersedia.', 'RENUNGAN_NOT_FOUND')
      return renunganService.checkin(user, latest.id)
    }

    case 'toggleRenunganLike': {
      return renunganService.toggleLike(user, idArg(args, 0, 'renunganId'))
    }

    case 'addRenunganComment': {
      const renunganId = idArg(args, 0, 'renunganId')
      const input = parse(createCommentSchema, { text: args[1] ?? '' })
      return renunganService.addComment(user, renunganId, input)
    }

    case 'setGrowthDate': {
      const milestoneId = parse(z.string().trim().min(1), args[0], 'Argumen milestone tidak valid.')
      const input = parse(setGrowthDateSchema, { date: optionalDateArg(args[1]) })
      return meService.setGrowthDate(user, milestoneId, input)
    }

    case 'addOtherTraining': {
      const input = parse(addOtherTrainingSchema, args[0] ?? {})
      return meService.addOtherTraining(user, input)
    }

    case 'removeOtherTraining': {
      return meService.removeOtherTraining(user, idArg(args, 0, 'id'))
    }

    case 'addInvitation': {
      const input = parse(addInvitationSchema, { invitedName: args[0] ?? '' })
      return meService.addInvitation(user, input)
    }

    case 'addPrayer': {
      requireRole(user, ['coach', 'super_admin'])
      const input = parse(createPrayerSchema, args[0] ?? {})
      return prayersService.create(user, input)
    }

    case 'prayFor': {
      requireRole(user, ['coach', 'super_admin'])
      return prayersService.pray(user, idArg(args, 0, 'id'))
    }

    case 'submitServiceApplication': {
      const input = parse(createServiceApplicationSchema, args[0] ?? {})
      return serviceApplicationsService.create(user, input)
    }

    case 'toggleApplicationReviewed': {
      const id = idArg(args, 0, 'id')
      const current = await prisma.serviceApplication.findUnique({ where: { id }, select: { reviewed: true } })
      if (!current) throw new NotFoundError('Pengajuan pelayanan tidak ditemukan.', 'APPLICATION_NOT_FOUND')
      return serviceApplicationsService.setReviewed(user, id, { reviewed: !current.reviewed })
    }

    case 'toggleAttendance': {
      const groupId = idArg(args, 0, 'groupId')
      const meetingId = idArg(args, 1, 'meetingId')
      const memberId = idArg(args, 2, 'memberId')
      const current = await prisma.attendance.findUnique({
        where: { meetingId_memberId: { meetingId, memberId } },
        select: { present: true },
      })
      return careGroupsService.updateAttendance(user, groupId, meetingId, memberId, {
        present: !(current?.present ?? false),
      })
    }

    case 'setAttendanceNote': {
      const groupId = idArg(args, 0, 'groupId')
      const meetingId = idArg(args, 1, 'meetingId')
      const memberId = idArg(args, 2, 'memberId')
      const input = parse(attendanceSchema, { note: args[3] ?? '' })
      return careGroupsService.updateAttendance(user, groupId, meetingId, memberId, input)
    }

    case 'addMemberToGroup': {
      const groupId = idArg(args, 0, 'groupId')
      const input = parse(addMemberSchema, args[1] ?? {})
      return careGroupsService.addMember(user, groupId, input)
    }

    case 'moveMember': {
      requireRole(user, ['super_admin'])
      const memberId = idArg(args, 0, 'memberId')
      const fromGroupId = idArg(args, 1, 'fromGroupId')
      const input = parse(moveMemberSchema, { toGroupId: args[2] })
      return careGroupsService.moveMember(user, fromGroupId, memberId, input)
    }

    case 'addEvent': {
      requireRole(user, STAFF_ROLES)
      const input = parse(createEventSchema, args[0] ?? {})
      return eventsService.create(user, input)
    }

    case 'addMeetingToGroup': {
      const groupId = idArg(args, 0, 'groupId')
      const input = parse(meetingSchema, args[1] ?? {})
      return careGroupsService.addMeeting(user, groupId, input)
    }

    case 'updateMeeting': {
      const groupId = idArg(args, 0, 'groupId')
      const meetingId = idArg(args, 1, 'meetingId')
      const input = parse(meetingSchema, args[2] ?? {})
      return careGroupsService.updateMeeting(user, groupId, meetingId, input)
    }

    case 'setCgDescription': {
      const groupId = idArg(args, 0, 'groupId')
      const input = parse(setDescriptionSchema, { description: args[1] ?? '' })
      return careGroupsService.setDescription(user, groupId, input)
    }

    case 'addCareGroup': {
      requireRole(user, ['super_admin'])
      const input = parse(createCareGroupSchema, args[0] ?? {})
      return careGroupsService.create(user, input)
    }

    case 'setCareGroupLeader': {
      requireRole(user, ['super_admin'])
      const groupId = idArg(args, 0, 'groupId')
      const input = parse(assignLeaderSchema, { memberId: args[1] })
      return careGroupsService.assignLeader(user, groupId, input)
    }

    case 'setCareGroupCoach': {
      requireRole(user, ['super_admin'])
      const groupId = idArg(args, 0, 'groupId')
      const input = parse(assignCoachSchema, { coachId: args[1] ? String(args[1]) : null })
      return careGroupsService.assignCoach(user, groupId, input)
    }

    case 'updateProfile': {
      const input = parse(updateMeSchema, args[0] ?? {})
      return usersService.updateMe(user, input)
    }

    case 'requestMemberTransfer': {
      const input = parse(createTransferRequestSchema, args[0] ?? {})
      return transfersService.create(user, input)
    }

    case 'resolveTransferRequest': {
      const id = idArg(args, 0, 'id')
      const input = parse(resolveTransferRequestSchema, { approve: args[1] })
      return transfersService.resolve(user, id, input)
    }

    case 'setPengurusJobdesk': {
      const groupId = idArg(args, 0, 'groupId')
      const text = parse(z.string().max(6000), args[1] ?? '')
      const items = text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
      const input = parse(setJobdeskSchema, { items })
      return careGroupsService.setJobdesk(user, groupId, input)
    }

    case 'addMateri': {
      requireRole(user, ['super_admin'])
      const raw = (args[0] && typeof args[0] === 'object' ? args[0] : {}) as Record<string, unknown>
      const rawQuestions = raw.questions
      const questions = Array.isArray(rawQuestions)
        ? rawQuestions
        : typeof rawQuestions === 'string'
          ? rawQuestions
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
          : []
      const input = parse(createMateriSchema, { ...raw, questions })
      return materiService.create(input)
    }

    case 'addActivityPhoto': {
      const groupId = idArg(args, 0, 'groupId')
      const input = parse(activityPhotoSchema, args[1] ?? {})
      return careGroupsService.addActivityPhoto(user, groupId, input)
    }

    default:
      throw new AppError(400, 'SYNC_ACTION_UNSUPPORTED', `Aksi sync "${action}" tidak didukung server.`)
  }
}

function isPermanentError(error: unknown): boolean {
  if (error instanceof AppError) return error.statusCode >= 400 && error.statusCode < 500
  if (typeof error === 'object' && error !== null) {
    const code = (error as { code?: unknown }).code
    return code === 'P2002' || code === 'P2003' || code === 'P2025'
  }
  return false
}

function toSyncError(error: unknown): { code: string; message: string } {
  if (error instanceof AppError) return { code: error.code, message: error.message }
  const prismaCode = typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined
  if (prismaCode === 'P2002') {
    return { code: 'CONFLICT', message: 'Data dengan nilai unik yang sama sudah ada.' }
  }
  if (prismaCode === 'P2025') {
    return { code: 'NOT_FOUND', message: 'Data tidak ditemukan.' }
  }
  if (prismaCode === 'P2003') {
    return { code: 'CONFLICT', message: 'Data masih dipakai oleh data lain.' }
  }
  return { code: 'SYNC_FAILED', message: 'Aksi gagal diproses.' }
}

async function applyEntry(user: AuthUser, entry: SyncEntry): Promise<{ ack: SyncAck; newlyApplied: boolean }> {
  const existing = await prisma.syncOperation.findUnique({
    where: { userId_entryId: { userId: user.id, entryId: entry.id } },
  })
  if (existing) {
    if (existing.status === 'applied') return { ack: { id: entry.id, ok: true }, newlyApplied: false }
    return {
      ack: {
        id: entry.id,
        ok: false,
        retryable: false,
        code: existing.errorCode ?? 'SYNC_REJECTED',
        error: existing.errorMessage ?? 'Aksi ditolak server.',
      },
      newlyApplied: false,
    }
  }

  try {
    const result = await applyAction(user, entry.action, entry.args)
    await prisma.syncOperation
      .create({
        data: {
          userId: user.id,
          entryId: entry.id,
          action: entry.action.slice(0, 80),
          status: 'applied',
        },
      })
      .catch(() => undefined)
    return {
      ack: { id: entry.id, ok: true, ...(result !== undefined ? { result } : {}) },
      newlyApplied: true,
    }
  } catch (error) {
    if (!isPermanentError(error)) {
      return {
        ack: {
          id: entry.id,
          ok: false,
          retryable: true,
          code: 'SYNC_TEMPORARY_ERROR',
          error: 'Gagal sementara di server. Coba lagi nanti.',
        },
        newlyApplied: false,
      }
    }
    const { code, message } = toSyncError(error)
    await prisma.syncOperation
      .create({
        data: {
          userId: user.id,
          entryId: entry.id,
          action: entry.action.slice(0, 80),
          status: 'rejected',
          errorCode: code.slice(0, 64),
          errorMessage: message.slice(0, 1000),
        },
      })
      .catch(() => undefined)
    return {
      ack: { id: entry.id, ok: false, retryable: false, code, error: message },
      newlyApplied: false,
    }
  }
}

async function collectPages<T>(
  fetchPage: (page: number) => Promise<{ items: T[]; meta: { totalPages: number } }>,
): Promise<T[]> {
  const items: T[] = []
  let page = 1
  for (;;) {
    const result = await fetchPage(page)
    items.push(...result.items)
    if (page >= result.meta.totalPages) break
    page++
  }
  return items
}

async function buildSnapshot(user: AuthUser) {
  const isSuper = user.role === 'super_admin'
  const isStaff = STAFF_ROLES.includes(user.role)
  const canPray = user.role === 'coach' || isSuper

  const [account, meta, directory, summaries, materi, events, announcements, renungan] = await Promise.all([
    authService.me(user.id),
    Promise.resolve(metaService.get()),
    careGroupsService.directory(),
    careGroupsService.listAccessible(user),
    materiService.list(),
    eventsService.list({}),
    announcementsService.list(),
    renunganService.list(user),
  ])

  const careGroups = await Promise.all(summaries.map((group) => careGroupsService.detail(user, group.id)))

  const [growth, journey, invitations, statistics] = await Promise.all([
    meService.growth(user),
    meService.journey(user),
    meService.invitations(user),
    isStaff ? careGroupsService.statistics(user) : Promise.resolve(null),
  ])

  const prayers = canPray ? await prayersService.list(user) : []

  const serviceApplications =
    user.role === 'coach'
      ? []
      : await collectPages((page) => serviceApplicationsService.list(user, { page, pageSize: 100 }))

  let transferRequests: unknown[] = []
  if (user.role === 'admin' || isSuper) {
    transferRequests = await transfersService.list(user, {})
  } else if (user.role === 'jemaat') {
    transferRequests = await transfersService.listMine(user)
  }

  const pelayananCheckins =
    user.role === 'admin' || isSuper
      ? await collectPages((page) => pelayananService.listCheckins(user, { page, pageSize: 100 }))
      : await pelayananService.myCheckins(user)

  const users = isSuper
    ? await collectPages((page) => usersService.listUsers({ page, pageSize: 100 }))
    : []
  const pendingRegistrations = isSuper ? await usersService.listPendingRegistrations() : []

  return {
    user: account,
    today: meta.today,
    meta,
    careGroups,
    careGroupDirectory: directory,
    materi,
    events,
    announcements,
    renungan,
    prayers,
    pelayananCheckins,
    serviceApplications,
    transferRequests,
    invitations,
    journey,
    growth,
    statistics,
    users,
    pendingRegistrations,
  }
}

export const syncService = {
  async push(user: AuthUser, input: SyncPushInput): Promise<PushResult> {
    const acks: SyncAck[] = []
    let applied = 0

    for (const entry of input.entries) {
      const { ack, newlyApplied } = await applyEntry(user, entry)
      if (newlyApplied) applied++
      acks.push(ack)
    }

    const cursor = applied > 0 ? await bumpSyncRevision() : await getSyncRevision()
    return { acks, cursor: String(cursor) }
  },

  async pull(user: AuthUser, query: SyncPullQuery): Promise<PullResult> {
    const revision = await getSyncRevision()
    const cursor = String(revision)
    if (query.since === cursor) {
      return { cursor, changes: [] }
    }
    const data = await buildSnapshot(user)
    return { cursor, changes: [{ type: 'snapshot', data }] }
  },
}
