import type { FastifyReply, FastifyRequest } from 'fastify'
import type { Role } from '@prisma/client'
import { prisma } from '../infra/prisma.js'
import { ForbiddenError, UnauthorizedError } from '../lib/errors.js'
import { verifyAccessToken } from '../lib/tokens.js'
import type { AuthUser } from '../types/fastify.js'

/**
 * Verifies the Bearer access token and loads the caller fresh from the database so role changes
 * and deactivation take effect immediately. Attaches `request.authUser`.
 */
export async function authenticate(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
  const header = request.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    throw new UnauthorizedError('Kamu harus masuk terlebih dahulu.', 'UNAUTHORIZED')
  }
  const token = header.slice('Bearer '.length).trim()
  if (!token) throw new UnauthorizedError('Kamu harus masuk terlebih dahulu.', 'UNAUTHORIZED')

  const payload = await verifyAccessToken(token)
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      name: true,
      initials: true,
      phone: true,
      role: true,
      journeyStageId: true,
      careGroupId: true,
      memberId: true,
      isActive: true,
    },
  })
  if (!user || !user.isActive) {
    throw new UnauthorizedError('Sesi tidak valid atau sudah berakhir. Silakan masuk lagi.', 'INVALID_TOKEN')
  }

  const authUser: AuthUser = {
    id: user.id,
    name: user.name,
    initials: user.initials,
    phone: user.phone,
    role: user.role,
    journeyStageId: user.journeyStageId,
    careGroupId: user.careGroupId,
    memberId: user.memberId,
  }
  request.authUser = authUser
}

/** Pre-handler factory: authenticates, then requires one of the allowed roles (RBAC in server). */
export function requireRoles(...roles: Role[]) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    await authenticate(request, reply)
    const user = request.authUser
    if (!user || !roles.includes(user.role)) {
      throw new ForbiddenError('Kamu tidak punya akses untuk tindakan ini.', 'FORBIDDEN')
    }
  }
}

/** Route handlers/services can call this after `authenticate`/`requireRoles` ran. */
export function requireAuthUser(request: FastifyRequest): AuthUser {
  if (!request.authUser) throw new UnauthorizedError('Kamu harus masuk terlebih dahulu.', 'UNAUTHORIZED')
  return request.authUser
}
