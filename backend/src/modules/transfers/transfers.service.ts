import type { AuthUser } from '../../types/fastify.js'
import { prisma } from '../../infra/prisma.js'
import { clock } from '../../lib/clock.js'
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../lib/errors.js'
import { parseDateOnly, toDateOnly } from '../../domain/date.js'
import { clampText, LIMITS } from '../../domain/validation.js'
import { moveMemberTx } from '../care-groups/move-member.js'
import { transfersRepository as repo, type TransferRequestWithRelations } from './transfers.repository.js'
import type {
  CreateTransferRequestInput,
  ListTransferRequestsQuery,
  ResolveTransferRequestInput,
} from './transfers.schemas.js'

function toTransferDto(row: TransferRequestWithRelations) {
  return {
    id: row.id,
    memberId: row.memberId,
    memberName: row.member.name,
    fromGroupId: row.fromGroupId,
    fromGroupName: row.fromGroup.name,
    toGroupId: row.toGroupId,
    toGroupName: row.toGroup.name,
    reason: row.reason,
    requestedBy: row.requestedBy.name,
    date: toDateOnly(row.date),
    status: row.status,
  }
}

export const transfersService = {
  async create(authUser: AuthUser, input: CreateTransferRequestInput) {
    if (authUser.role !== 'admin' || !authUser.careGroupId) {
      throw new ForbiddenError('Hanya Ketua Komsel yang dapat meneruskan permintaan pindah CG.', 'FORBIDDEN')
    }
    const fromGroupId = authUser.careGroupId

    const [fromGroup, toGroup, member] = await Promise.all([
      repo.findGroup(prisma, fromGroupId),
      repo.findGroup(prisma, input.toGroupId),
      repo.findMemberInGroup(prisma, fromGroupId, input.memberId),
    ])
    if (!fromGroup) throw new NotFoundError('Care Group asal tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
    if (!toGroup) throw new NotFoundError('Care Group tujuan tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
    if (!member) throw new NotFoundError('Anggota tidak ditemukan di Care Group ini.', 'MEMBER_NOT_FOUND')
    if (fromGroup.id === toGroup.id) {
      throw new BadRequestError('Care Group tujuan harus berbeda.', 'SAME_CARE_GROUP')
    }
    if (member.role === 'Leader') {
      throw new BadRequestError('Leader tidak dapat dipindahkan lewat permintaan pindah anggota.', 'LEADER_CANNOT_TRANSFER')
    }

    const pending = await repo.findPendingForMember(prisma, input.memberId)
    if (pending) {
      throw new ConflictError(`${member.name} sudah punya permintaan pindah yang menunggu Admin.`, 'TRANSFER_PENDING')
    }

    const created = await repo.create(prisma, {
      memberId: input.memberId,
      fromGroupId,
      toGroupId: input.toGroupId,
      reason: clampText(input.reason, LIMITS.reason, { multiline: true }),
      requestedById: authUser.id,
      date: parseDateOnly(clock.today()),
      status: 'menunggu',
    })
    return toTransferDto(created)
  },

  async listMine(authUser: AuthUser) {
    if (!authUser.memberId) return []
    const rows = await repo.findMany(prisma, { memberId: authUser.memberId })
    return rows.map(toTransferDto)
  },

  async list(authUser: AuthUser, query: ListTransferRequestsQuery) {
    const where: { fromGroupId?: string; status?: 'menunggu' | 'dipindahkan' | 'ditolak' } = {}
    if (query.status) where.status = query.status
    if (authUser.role === 'admin') {
      if (!authUser.careGroupId) return []
      where.fromGroupId = authUser.careGroupId
    } else if (authUser.role !== 'super_admin') {
      throw new ForbiddenError('Kamu tidak punya akses ke permintaan pindah CG.', 'FORBIDDEN')
    }
    const rows = await repo.findMany(prisma, where)
    return rows.map(toTransferDto)
  },

  async resolve(authUser: AuthUser, id: string, input: ResolveTransferRequestInput) {
    if (authUser.role !== 'super_admin') {
      throw new ForbiddenError('Hanya Super Admin yang dapat memproses permintaan pindah CG.', 'FORBIDDEN')
    }
    const request = await repo.findById(prisma, id)
    if (!request) throw new NotFoundError('Permintaan pindah tidak ditemukan.', 'TRANSFER_NOT_FOUND')
    if (request.status !== 'menunggu') {
      throw new ConflictError('Permintaan pindah ini sudah diproses.', 'TRANSFER_ALREADY_RESOLVED')
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (input.approve) {
        await moveMemberTx(tx, {
          memberId: request.memberId,
          fromGroupId: request.fromGroupId,
          toGroupId: request.toGroupId,
        })
      }
      return repo.updateStatus(tx, id, input.approve ? 'dipindahkan' : 'ditolak')
    })
    return toTransferDto(updated)
  },
}
