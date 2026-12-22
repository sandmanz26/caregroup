import type { User } from '@prisma/client'
import { env } from '../../env.js'
import { prisma, type DbClient } from '../../infra/prisma.js'
import { clock } from '../../lib/clock.js'
import { BadRequestError, ConflictError, TooManyRequestsError, UnauthorizedError } from '../../lib/errors.js'
import { dummyVerify, hashPassword, verifyPassword } from '../../lib/password.js'
import { toAccount, toPublicMemberProfile, type AccountDto } from '../../lib/presenters.js'
import {
  generateRefreshToken,
  hashRefreshToken,
  refreshTokenExpiry,
  signAccessToken,
} from '../../lib/tokens.js'
import { parseDateOnly } from '../../domain/date.js'
import { validateName, validateNewPassword, validatePhone } from '../../domain/validation.js'
import { authRepository } from './auth.repository.js'
import type {
  ChangePasswordInput,
  LoginInput,
  LogoutInput,
  RefreshInput,
  RegisterInput,
} from './auth.schemas.js'

export interface RequestMeta {
  ipAddress?: string | null
  userAgent?: string | null
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
  refreshExpiresAt: string
}

const INVALID_CREDENTIALS = 'Nomor WA atau kata sandi salah.'

async function issueTokens(db: DbClient, user: Pick<User, 'id' | 'role'>, meta: RequestMeta): Promise<TokenPair> {
  const accessToken = await signAccessToken({ userId: user.id, role: user.role })
  const { token, tokenHash } = generateRefreshToken()
  const expiresAt = refreshTokenExpiry(clock.now())
  await authRepository.createRefreshToken(db, {
    userId: user.id,
    tokenHash,
    expiresAt,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  })
  return {
    accessToken,
    refreshToken: token,
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
    refreshExpiresAt: expiresAt.toISOString(),
  }
}

function lockoutSecondsRemaining(user: Pick<User, 'lockedUntil'>): number {
  if (!user.lockedUntil) return 0
  const remainingMs = user.lockedUntil.getTime() - clock.now().getTime()
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0
}

function lockoutError(seconds: number): TooManyRequestsError {
  return new TooManyRequestsError(
    `Terlalu banyak percobaan. Coba lagi dalam ${seconds} detik.`,
    'LOGIN_LOCKED',
    { retryAfterSec: seconds },
  )
}

export const authService = {
  /** Public self-registration: queues a pending entry (no account until Super Admin approves). */
  async register(input: RegisterInput): Promise<{ pending: true }> {
    const nameCheck = validateName(input.name)
    if (!nameCheck.ok) throw new BadRequestError(nameCheck.error, 'VALIDATION_ERROR')
    const phoneCheck = validatePhone(input.phone)
    if (!phoneCheck.ok) throw new BadRequestError(phoneCheck.error, 'VALIDATION_ERROR')
    const phone = phoneCheck.value

    const [existingUser, existingPending] = await Promise.all([
      authRepository.findUserByPhone(prisma, phone),
      authRepository.findPendingByPhone(prisma, phone),
    ])
    if (existingUser) throw new ConflictError('Nomor WA ini sudah terdaftar. Silakan masuk.', 'PHONE_REGISTERED')
    if (existingPending) {
      throw new ConflictError('Nomor WA ini sudah mengajukan pendaftaran. Mohon tunggu persetujuan admin.', 'PHONE_PENDING')
    }

    try {
      await authRepository.createPendingRegistration(prisma, {
        name: nameCheck.value,
        phone,
        date: parseDateOnly(clock.today()),
      })
    } catch (error) {
      // Unique constraint race on the same phone number.
      if (typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002') {
        throw new ConflictError('Nomor WA ini sudah mengajukan pendaftaran. Mohon tunggu persetujuan admin.', 'PHONE_PENDING')
      }
      throw error
    }
    return { pending: true }
  },

  async login(input: LoginInput, meta: RequestMeta = {}): Promise<{ user: AccountDto } & TokenPair> {
    const phoneCheck = validatePhone(input.phone)
    const phone = phoneCheck.ok ? phoneCheck.value : ''
    const now = clock.now()

    const user = phone ? await authRepository.findUserByPhone(prisma, phone) : null
    if (!user) {
      // Burn comparable time so a missing account isn't distinguishable from a wrong password.
      await dummyVerify(input.password)
      throw new UnauthorizedError(INVALID_CREDENTIALS, 'INVALID_CREDENTIALS')
    }

    const remaining = lockoutSecondsRemaining(user)
    if (remaining > 0) throw lockoutError(remaining)

    if (!user.isActive) {
      await dummyVerify(input.password)
      throw new UnauthorizedError(INVALID_CREDENTIALS, 'INVALID_CREDENTIALS')
    }

    const passwordOk = await verifyPassword(user.passwordHash, input.password)
    if (!passwordOk) {
      const failures = user.failedLoginAttempts + 1
      if (failures >= env.LOGIN_MAX_FAILURES) {
        const lockedUntil = new Date(now.getTime() + env.LOGIN_LOCKOUT_SECONDS * 1000)
        await authRepository.markLoginFailure(prisma, user.id, { failedLoginAttempts: 0, lockedUntil })
        throw lockoutError(env.LOGIN_LOCKOUT_SECONDS)
      }
      await authRepository.markLoginFailure(prisma, user.id, { failedLoginAttempts: failures, lockedUntil: null })
      throw new UnauthorizedError(INVALID_CREDENTIALS, 'INVALID_CREDENTIALS')
    }

    await authRepository.markLoginSuccess(prisma, user.id)
    const tokens = await issueTokens(prisma, user, meta)
    return { user: toAccount(user), ...tokens }
  },

  async refresh(input: RefreshInput, meta: RequestMeta = {}): Promise<{ user: AccountDto } & TokenPair> {
    const tokenHash = hashRefreshToken(input.refreshToken)
    const existing = await authRepository.findRefreshTokenByHash(prisma, tokenHash)
    if (!existing) throw new UnauthorizedError('Sesi tidak valid. Silakan masuk lagi.', 'INVALID_REFRESH_TOKEN')

    if (existing.revokedAt) {
      // Token reuse after rotation/revocation: assume theft and revoke every session of this user.
      await authRepository.revokeAllRefreshTokens(prisma, existing.userId)
      throw new UnauthorizedError('Sesi sudah tidak berlaku. Silakan masuk lagi.', 'REFRESH_TOKEN_REUSED')
    }
    if (existing.expiresAt.getTime() <= clock.now().getTime()) {
      await authRepository.revokeRefreshToken(prisma, existing.id)
      throw new UnauthorizedError('Sesi sudah berakhir. Silakan masuk lagi.', 'REFRESH_TOKEN_EXPIRED')
    }
    if (!existing.user.isActive) {
      await authRepository.revokeAllRefreshTokens(prisma, existing.userId)
      throw new UnauthorizedError('Akun tidak aktif.', 'ACCOUNT_INACTIVE')
    }

    const { token, tokenHash: newHash } = generateRefreshToken()
    const expiresAt = refreshTokenExpiry(clock.now())
    const accessToken = await signAccessToken({ userId: existing.user.id, role: existing.user.role })

    await prisma.$transaction(async (tx) => {
      await authRepository.revokeRefreshToken(tx, existing.id, newHash)
      await authRepository.createRefreshToken(tx, {
        userId: existing.user.id,
        tokenHash: newHash,
        expiresAt,
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
      })
    })

    return {
      user: toAccount(existing.user),
      accessToken,
      refreshToken: token,
      expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
      refreshExpiresAt: expiresAt.toISOString(),
    }
  },

  async logout(userId: string, input: LogoutInput): Promise<{ ok: true }> {
    if (input.refreshToken) {
      await authRepository.revokeRefreshTokenByHash(prisma, hashRefreshToken(input.refreshToken), userId)
    }
    return { ok: true }
  },

  async me(userId: string) {
    const user = await authRepository.findUserWithMember(prisma, userId)
    if (!user) throw new UnauthorizedError('Akun tidak ditemukan.', 'ACCOUNT_NOT_FOUND')
    return {
      ...toAccount(user),
      ...toPublicMemberProfile(user.member),
    }
  },

  async changePassword(userId: string, input: ChangePasswordInput): Promise<{ ok: true }> {
    const user = await authRepository.findUserById(prisma, userId)
    if (!user) throw new UnauthorizedError('Belum masuk.', 'UNAUTHORIZED')

    const currentOk = await verifyPassword(user.passwordHash, input.currentPassword)
    if (!currentOk) throw new BadRequestError('Kata sandi saat ini salah.', 'INVALID_CURRENT_PASSWORD')

    const policy = validateNewPassword(input.newPassword)
    if (!policy.ok) throw new BadRequestError(policy.error, 'WEAK_PASSWORD')
    if (input.newPassword === input.currentPassword) {
      throw new BadRequestError('Kata sandi baru harus berbeda dari yang lama.', 'SAME_PASSWORD')
    }

    const passwordHash = await hashPassword(input.newPassword)
    const keepHash = input.refreshToken ? hashRefreshToken(input.refreshToken) : undefined
    await prisma.$transaction(async (tx) => {
      await authRepository.updatePassword(tx, user.id, passwordHash)
      await authRepository.revokeAllRefreshTokens(tx, user.id, keepHash)
    })
    return { ok: true }
  },
}
