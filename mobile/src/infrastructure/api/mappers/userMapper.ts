import type { CreatedUserResult, ManagedUser } from '@/domain/entities/user'
import type { PendingRegistration } from '@/domain/types'
import type { ManagedUserDto, PendingRegistrationDto } from '../dto/user'

export function toManagedUser(dto: ManagedUserDto): ManagedUser {
  return {
    id: dto.id,
    ...(dto.username ? { username: dto.username } : {}),
    role: dto.role,
    name: dto.name,
    initials: dto.initials,
    phone: dto.phone,
    journeyStageId: dto.journeyStageId,
    careGroupId: dto.careGroupId,
    memberId: dto.memberId ?? null,
    ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
    ...(dto.createdAt ? { createdAt: dto.createdAt } : {}),
  }
}

export function toPendingRegistration(dto: PendingRegistrationDto): PendingRegistration {
  return {
    id: dto.id,
    name: dto.name,
    phone: dto.phone,
    date: dto.date,
  }
}

export function toCreatedUserResult(dto: {
  user: ManagedUserDto
  temporaryPassword: string
}): CreatedUserResult {
  return {
    user: toManagedUser(dto.user),
    temporaryPassword: dto.temporaryPassword,
  }
}
