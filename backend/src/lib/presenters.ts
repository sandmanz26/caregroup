import type { Role } from '@prisma/client'

/** Account shape exposed to clients (never includes passwordHash or login throttling fields). */
export interface AccountDto {
  id: string
  username?: string
  role: Role
  name: string
  initials: string
  phone: string
  journeyStageId: string
  careGroupId: string | null
  memberId: string | null
}

export function toAccount(user: {
  id: string
  username?: string | null
  role: Role
  name: string
  initials: string
  phone: string
  journeyStageId: string
  careGroupId: string | null
  memberId: string | null
}): AccountDto {
  return {
    id: user.id,
    ...(user.username ? { username: user.username } : {}),
    role: user.role,
    name: user.name,
    initials: user.initials,
    phone: user.phone,
    journeyStageId: user.journeyStageId,
    careGroupId: user.careGroupId,
    memberId: user.memberId,
  }
}

export function toPublicMemberProfile(member: {
  address: string | null
  university: string | null
  birthDate: string | null
} | null) {
  return {
    address: member?.address ?? null,
    university: member?.university ?? null,
    birthDate: member?.birthDate ?? null,
  }
}
