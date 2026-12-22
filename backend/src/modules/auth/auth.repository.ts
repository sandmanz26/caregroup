import type { Prisma } from '@prisma/client'
import type { DbClient } from '../../infra/prisma.js'

export const authRepository = {
  findUserByPhone(db: DbClient, phone: string) {
    return db.user.findUnique({ where: { phone } })
  },

  findUserById(db: DbClient, id: string) {
    return db.user.findUnique({ where: { id } })
  },

  findUserWithMember(db: DbClient, id: string) {
    return db.user.findUnique({
      where: { id },
      include: { member: { select: { address: true, university: true, birthDate: true } } },
    })
  },

  findPendingByPhone(db: DbClient, phone: string) {
    return db.pendingRegistration.findUnique({ where: { phone } })
  },

  createPendingRegistration(db: DbClient, data: Prisma.PendingRegistrationCreateInput) {
    return db.pendingRegistration.create({ data })
  },

  markLoginSuccess(db: DbClient, userId: string) {
    return db.user.update({
      where: { id: userId },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    })
  },

  markLoginFailure(db: DbClient, userId: string, data: { failedLoginAttempts: number; lockedUntil: Date | null }) {
    return db.user.update({ where: { id: userId }, data })
  },

  updatePassword(db: DbClient, userId: string, passwordHash: string) {
    return db.user.update({ where: { id: userId }, data: { passwordHash } })
  },

  createRefreshToken(
    db: DbClient,
    data: {
      userId: string
      tokenHash: string
      expiresAt: Date
      ipAddress?: string | null
      userAgent?: string | null
    },
  ) {
    return db.refreshToken.create({ data })
  },

  findRefreshTokenByHash(db: DbClient, tokenHash: string) {
    return db.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    })
  },

  revokeRefreshToken(db: DbClient, id: string, replacedByHash?: string) {
    return db.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date(), ...(replacedByHash ? { replacedByHash } : {}) },
    })
  },

  revokeRefreshTokenByHash(db: DbClient, tokenHash: string, userId?: string) {
    return db.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null, ...(userId ? { userId } : {}) },
      data: { revokedAt: new Date() },
    })
  },

  revokeAllRefreshTokens(db: DbClient, userId: string, exceptTokenHash?: string) {
    return db.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(exceptTokenHash ? { tokenHash: { not: exceptTokenHash } } : {}),
      },
      data: { revokedAt: new Date() },
    })
  },
}
