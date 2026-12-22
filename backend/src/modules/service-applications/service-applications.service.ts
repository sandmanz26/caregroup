import type { Prisma } from '@prisma/client'
import type { AuthUser } from '../../types/fastify.js'
import { prisma } from '../../infra/prisma.js'
import { clock } from '../../lib/clock.js'
import { BadRequestError, ForbiddenError, NotFoundError } from '../../lib/errors.js'
import { buildMeta, paginationSkip } from '../../lib/schemas.js'
import { parseDateOnly, toDateOnly } from '../../domain/date.js'
import { canApplyForPelayanan } from '../../domain/pelayanan.js'
import { PELAYANAN_ROLES } from '../../domain/reference-data.js'
import { clampText } from '../../domain/validation.js'
import {
  serviceApplicationsRepository as repo,
  type ServiceApplicationWithRelations,
} from './service-applications.repository.js'
import type {
  CreateServiceApplicationInput,
  ListServiceApplicationsQuery,
  UpdateReviewedInput,
} from './service-applications.schemas.js'

function toApplicationDto(row: ServiceApplicationWithRelations) {
  return {
    id: row.id,
    memberId: row.memberId,
    memberName: row.memberName,
    careGroupId: row.careGroupId,
    careGroupName: row.careGroup?.name ?? '-',
    roleId: row.roleId,
    roleName: row.roleName,
    reason: row.reason,
    availability: row.availability,
    date: toDateOnly(row.date),
    reviewed: row.reviewed,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
  }
}

export const serviceApplicationsService = {
  async create(authUser: AuthUser, input: CreateServiceApplicationInput) {
    if (authUser.role !== 'jemaat') {
      throw new ForbiddenError('Hanya Anggota yang dapat mengajukan pelayanan.', 'FORBIDDEN')
    }
    if (!canApplyForPelayanan(authUser)) {
      throw new ForbiddenError(
        'Selesaikan proses menjadi member Care Group dulu untuk bisa mengajukan pelayanan.',
        'PELAYANAN_LOCKED',
      )
    }
    if (!authUser.memberId) {
      throw new BadRequestError('Akun ini belum terhubung ke data anggota Care Group.', 'NO_MEMBER')
    }
    const role = PELAYANAN_ROLES.find((item) => item.id === input.roleId)
    if (!role) throw new BadRequestError('Peran pelayanan tidak dikenal.', 'VALIDATION_ERROR')

    const row = await repo.create(prisma, {
      memberId: authUser.memberId,
      userId: authUser.id,
      memberName: authUser.name,
      careGroupId: authUser.careGroupId,
      roleId: role.id,
      roleName: role.name,
      reason: clampText(input.reason, 500, { multiline: true }),
      availability: clampText(input.availability, 500),
      date: parseDateOnly(clock.today()),
      reviewed: false,
    })
    return toApplicationDto(row)
  },

  async list(authUser: AuthUser, query: ListServiceApplicationsQuery) {
    const where: Prisma.ServiceApplicationWhereInput = {}
    if (query.reviewed !== undefined) where.reviewed = query.reviewed

    if (authUser.role === 'jemaat') {
      where.OR = [
        { memberId: authUser.memberId ?? '__none__' },
        { userId: authUser.id },
      ]
    } else if (authUser.role === 'admin') {
      where.careGroupId = authUser.careGroupId ?? '__none__'
    } else if (authUser.role === 'super_admin') {
      if (query.careGroupId) where.careGroupId = query.careGroupId
    } else {
      throw new ForbiddenError('Kamu tidak punya akses ke pengajuan pelayanan.', 'FORBIDDEN')
    }

    const [rows, total] = await repo.findMany(prisma, where, paginationSkip(query), query.pageSize)
    return {
      items: rows.map(toApplicationDto),
      meta: buildMeta(query, total),
    }
  },

  async setReviewed(authUser: AuthUser, id: string, input: UpdateReviewedInput) {
    const application = await repo.findById(prisma, id)
    if (!application) throw new NotFoundError('Pengajuan pelayanan tidak ditemukan.', 'APPLICATION_NOT_FOUND')

    if (authUser.role === 'admin') {
      if (!authUser.careGroupId || application.careGroupId !== authUser.careGroupId) {
        throw new ForbiddenError('Pengajuan ini berasal dari Care Group lain.', 'FORBIDDEN')
      }
    } else if (authUser.role !== 'super_admin') {
      throw new ForbiddenError('Kamu tidak punya akses untuk meninjau pengajuan ini.', 'FORBIDDEN')
    }

    const updated = await repo.updateReviewed(prisma, id, {
      reviewed: input.reviewed,
      reviewedAt: input.reviewed ? new Date() : null,
      reviewedById: input.reviewed ? authUser.id : null,
    })
    return toApplicationDto(updated)
  },
}
