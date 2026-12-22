import type { Role } from '@prisma/client'

/** The authenticated caller, loaded fresh from the database on every request. */
export interface AuthUser {
  id: string
  name: string
  initials: string
  phone: string
  role: Role
  journeyStageId: string
  careGroupId: string | null
  memberId: string | null
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthUser
  }
}
