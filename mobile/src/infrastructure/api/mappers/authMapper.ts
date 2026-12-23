import type { AuthTokens, AuthenticatedUser } from '@/domain/entities/auth'
import type { AuthTokensDto, UserDto } from '../dto/auth'

export function toAuthenticatedUser(dto: UserDto): AuthenticatedUser {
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
    address: dto.address ?? null,
    university: dto.university ?? null,
    birthDate: dto.birthDate ?? null,
  }
}

export function toAuthTokens(dto: AuthTokensDto): AuthTokens {
  return {
    accessToken: dto.accessToken,
    refreshToken: dto.refreshToken,
    expiresIn: dto.expiresIn,
    ...(dto.refreshExpiresAt ? { refreshExpiresAt: dto.refreshExpiresAt } : {}),
  }
}
