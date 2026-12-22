import type { Prisma } from '@prisma/client'
import type { AuthUser } from '../../types/fastify.js'
import { prisma } from '../../infra/prisma.js'
import { clock } from '../../lib/clock.js'
import { BadRequestError, ForbiddenError } from '../../lib/errors.js'
import { buildMeta, paginationSkip } from '../../lib/schemas.js'
import { isDateOnOrBefore, parseDateOnly, toDateOnly } from '../../domain/date.js'
import { PRESENSI_PELAYANAN_LIST } from '../../domain/reference-data.js'
import { computeServiceRecap } from '../../domain/pelayanan.js'
import { clampText, LIMITS } from '../../domain/validation.js'
import {
  pelayananRepository as repo,
  type PelayananCheckinWithRelations,
} from './pelayanan.repository.js'
import type {
  CreatePelayananCheckinInput,
  ListPelayananCheckinsQuery,
  RecapQuery,
} from './pelayanan.schemas.js'

function toCheckinDto(row: PelayananCheckinWithRelations) {
  return {
    id: row.id,
    memberId: row.memberId,
    memberName: row.member?.name ?? row.user?.name ?? 'Tanpa nama',
    careGroupId: row.careGroupId,
    careGroupName: row.careGroup?.name ?? '-',
    roleName: row.roleName,
    date: toDateOnly(row.date),
    note: row.note ?? '',
  }
}

export const pelayananService = {
  async myCheckins(authUser: AuthUser) {
    const rows = await repo.findMine(prisma, authUser.id, authUser.memberId)
    return rows.map(toCheckinDto)
  },

  async createCheckin(authUser: AuthUser, input: CreatePelayananCheckinInput) {
    if (!authUser.memberId || !authUser.careGroupId) {
      throw new BadRequestError(
        'Presensi pelayanan bisa diisi setelah kamu tergabung dalam salah satu Care Group.',
        'NO_CARE_GROUP',
      )
    }
    if (!PRESENSI_PELAYANAN_LIST.includes(input.roleName)) {
      throw new BadRequestError('Bidang pelayanan tidak dikenal.', 'VALIDATION_ERROR')
    }
    const today = clock.today()
    const date = input.date ?? today
    if (!isDateOnOrBefore(date, today)) {
      throw new BadRequestError('Tanggal presensi tidak boleh di masa depan.', 'FUTURE_DATE')
    }

    const row = await repo.create(prisma, {
      memberId: authUser.memberId,
      userId: authUser.id,
      careGroupId: authUser.careGroupId,
      roleName: input.roleName,
      date: parseDateOnly(date),
      note: input.note ? clampText(input.note, LIMITS.note) : null,
    })
    return toCheckinDto(row)
  },

  async listCheckins(authUser: AuthUser, query: ListPelayananCheckinsQuery) {
    const where: Prisma.PelayananCheckinWhereInput = {}
    if (authUser.role === 'admin') {
      where.careGroupId = authUser.careGroupId ?? '__none__'
    } else if (query.careGroupId) {
      where.careGroupId = query.careGroupId
    }
    if (query.memberId) where.memberId = query.memberId

    const [rows, total] = await repo.findMany(prisma, where, paginationSkip(query), query.pageSize)
    return {
      items: rows.map(toCheckinDto),
      meta: buildMeta(query, total),
    }
  },

  async recap(authUser: AuthUser, query: RecapQuery) {
    if (authUser.role !== 'super_admin') {
      throw new ForbiddenError('Rekap pelayanan hanya dapat dilihat oleh Super Admin.', 'FORBIDDEN')
    }
    const rows = await repo.findForRecap(prisma, query.careGroupId)
    return computeServiceRecap(
      rows.map((row) => ({
        memberId: row.memberId,
        memberName: row.member?.name ?? row.user?.name ?? 'Tanpa nama',
        careGroupName: row.careGroup?.name ?? '-',
        roleName: row.roleName,
        date: toDateOnly(row.date),
      })),
    )
  },
}
