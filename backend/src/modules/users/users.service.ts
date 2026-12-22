import type { Prisma } from '@prisma/client'
import type { AuthUser } from '../../types/fastify.js'
import { prisma, type DbClient } from '../../infra/prisma.js'
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../../lib/errors.js'
import { generateTemporaryPassword, hashPassword } from '../../lib/password.js'
import { toAccount, toPublicMemberProfile, type AccountDto } from '../../lib/presenters.js'
import { buildMeta, paginationSkip } from '../../lib/schemas.js'
import { toDateOnly } from '../../domain/date.js'
import {
  cleanText,
  initialsOf,
  validateBirthDate,
  validateName,
  validatePhone,
} from '../../domain/validation.js'
import { usersRepository } from './users.repository.js'
import type {
  ApproveRegistrationInput,
  CreateUserInput,
  ListUsersQuery,
  UpdateMeInput,
} from './users.schemas.js'

export interface CreatedUserResult {
  user: AccountDto
  temporaryPassword: string
}

async function createAccountRecord(db: DbClient, input: CreateUserInput): Promise<CreatedUserResult> {
  const nameCheck = validateName(input.name)
  if (!nameCheck.ok) throw new BadRequestError(nameCheck.error, 'VALIDATION_ERROR')
  const phoneCheck = validatePhone(input.phone)
  if (!phoneCheck.ok) throw new BadRequestError(phoneCheck.error, 'VALIDATION_ERROR')
  const name = nameCheck.value
  const phone = phoneCheck.value
  const initials = initialsOf(name)

  if (input.role === 'jemaat' && !input.careGroupId) {
    throw new BadRequestError('Anggota harus ditempatkan ke sebuah Care Group.', 'VALIDATION_ERROR')
  }

  if (input.role === 'jemaat' && input.careGroupId) {
    const group = await usersRepository.findCareGroup(db, input.careGroupId)
    if (!group) throw new NotFoundError('Care Group tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
  }

  const temporaryPassword = generateTemporaryPassword()
  const passwordHash = await hashPassword(temporaryPassword)

  if (input.role === 'jemaat' && input.careGroupId) {
    const member = await usersRepository.createMember(db, {
      careGroupId: input.careGroupId,
      name,
      initials,
      role: 'Anggota Baru',
      phone,
    })
    const user = await usersRepository.createUser(db, {
      name,
      initials,
      phone,
      passwordHash,
      role: 'jemaat',
      journeyStageId: 'newcomer',
      careGroupId: input.careGroupId,
      memberId: member.id,
    })
    return { user: toAccount(user), temporaryPassword }
  }

  const user = await usersRepository.createUser(db, {
    name,
    initials,
    phone,
    passwordHash,
    role: input.role,
    journeyStageId: input.role === 'admin' ? 'leader' : 'coach',
    careGroupId: null,
    memberId: null,
  })
  return { user: toAccount(user), temporaryPassword }
}

export const usersService = {
  async updateMe(authUser: AuthUser, input: UpdateMeInput) {
    let name: string | undefined
    let initials: string | undefined
    if (input.name !== undefined) {
      const nameCheck = validateName(input.name)
      if (!nameCheck.ok) throw new BadRequestError(nameCheck.error, 'VALIDATION_ERROR')
      name = nameCheck.value
      initials = initialsOf(name)
    }

    let birthDate: string | null | undefined
    if (input.birthDate !== undefined) {
      const birth = validateBirthDate(input.birthDate)
      if (!birth.ok) throw new BadRequestError(birth.error, 'VALIDATION_ERROR')
      birthDate = birth.value
    }

    const address = input.address !== undefined ? (input.address === null ? null : cleanText(input.address) || null) : undefined
    const university = input.university !== undefined ? (input.university === null ? null : cleanText(input.university) || null) : undefined

    const updated = await prisma.$transaction(async (tx) => {
      const userData: Prisma.UserUncheckedUpdateInput = {}
      if (name !== undefined) userData.name = name
      if (initials !== undefined) userData.initials = initials

      if (authUser.memberId) {
        const memberData: Prisma.MemberUncheckedUpdateInput = {}
        if (name !== undefined) memberData.name = name
        if (initials !== undefined) memberData.initials = initials
        if (address !== undefined) memberData.address = address
        if (university !== undefined) memberData.university = university
        if (birthDate !== undefined) memberData.birthDate = birthDate
        if (Object.keys(memberData).length > 0) {
          await usersRepository.updateMember(tx, authUser.memberId, memberData)
        }
      }

      const user = await usersRepository.updateUser(tx, authUser.id, userData)
      return user
    })

    return {
      ...toAccount(updated),
      ...toPublicMemberProfile(updated.member),
    }
  },

  async listUsers(query: ListUsersQuery) {
    const where: Prisma.UserWhereInput = {}
    if (query.role) where.role = query.role
    if (query.careGroupId) where.careGroupId = query.careGroupId
    if (query.search) {
      where.OR = [{ name: { contains: query.search } }, { phone: { contains: query.search } }]
    }
    const [rows, total] = await usersRepository.listUsers(
      prisma,
      where,
      paginationSkip(query),
      query.pageSize,
    )
    return {
      items: rows.map((row) => ({
        ...toAccount(row),
        isActive: row.isActive,
        createdAt: row.createdAt.toISOString(),
      })),
      meta: buildMeta(query, total),
    }
  },

  async getUser(id: string) {
    const user = await usersRepository.findById(prisma, id)
    if (!user) throw new NotFoundError('Akun tidak ditemukan.', 'USER_NOT_FOUND')
    return {
      ...toAccount(user),
      ...toPublicMemberProfile(user.member),
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
    }
  },

  async createUser(input: CreateUserInput): Promise<CreatedUserResult> {
    const phoneCheck = validatePhone(input.phone)
    if (!phoneCheck.ok) throw new BadRequestError(phoneCheck.error, 'VALIDATION_ERROR')
    const phone = phoneCheck.value

    const [existingUser, existingPending] = await Promise.all([
      usersRepository.findByPhone(prisma, phone),
      usersRepository.findPendingByPhone(prisma, phone),
    ])
    if (existingUser) throw new ConflictError('Nomor WA ini sudah terdaftar.', 'PHONE_REGISTERED')
    if (existingPending) {
      throw new ConflictError('Nomor WA ini masih menunggu persetujuan sebagai pendaftar baru.', 'PHONE_PENDING')
    }

    return prisma.$transaction(async (tx) => createAccountRecord(tx, { ...input, phone }))
  },

  async listPendingRegistrations() {
    const rows = await usersRepository.listPending(prisma)
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      date: toDateOnly(row.date),
    }))
  },

  async approvePendingRegistration(pendingId: string, input: ApproveRegistrationInput): Promise<CreatedUserResult> {
    const pending = await usersRepository.findPendingById(prisma, pendingId)
    if (!pending) throw new NotFoundError('Pendaftaran tidak ditemukan.', 'PENDING_NOT_FOUND')

    return prisma.$transaction(async (tx) => {
      const existing = await usersRepository.findByPhone(tx, pending.phone)
      if (existing) throw new ConflictError('Nomor WA pendaftar ini sudah terdaftar sebagai akun.', 'PHONE_REGISTERED')

      const created = await createAccountRecord(tx, {
        name: pending.name,
        phone: pending.phone,
        role: 'jemaat',
        careGroupId: input.careGroupId,
      })
      await usersRepository.deletePending(tx, pendingId)
      return created
    })
  },

  async rejectPendingRegistration(pendingId: string): Promise<{ ok: true }> {
    const pending = await usersRepository.findPendingById(prisma, pendingId)
    if (!pending) throw new NotFoundError('Pendaftaran tidak ditemukan.', 'PENDING_NOT_FOUND')
    await usersRepository.deletePending(prisma, pendingId)
    return { ok: true }
  },
}
