import type { MyGrowth, MyInvitation, MyJourney } from '@/domain/entities/me'
import type { GrowthDates, MilestoneId } from '@/domain/types'
import type { GrowthDto, InvitationDto, JourneyDto } from '../dto/me'

export function toMyJourney(dto: JourneyDto): MyJourney {
  return dto as MyJourney
}

export function toMyGrowth(dto: GrowthDto): MyGrowth {
  const growthDates: GrowthDates = {}
  for (const [key, value] of Object.entries(dto.growthDates)) {
    growthDates[key as MilestoneId] = value
  }
  return {
    milestones: dto.milestones,
    growthDates,
    otherTrainings: dto.otherTrainings,
  }
}

export function toMyInvitation(dto: InvitationDto): MyInvitation {
  return {
    id: dto.id,
    memberId: dto.memberId,
    careGroupId: dto.careGroupId,
    invitedName: dto.invitedName,
    date: dto.date,
  }
}
