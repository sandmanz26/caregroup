import type { AppMeta } from '@/domain/entities/meta'
import type { AppMetaDto } from '../dto/meta'

export function toAppMeta(dto: AppMetaDto): AppMeta {
  return {
    today: dto.today,
    roleLabels: dto.roleLabels,
    journeyStages: dto.journeyStages as AppMeta['journeyStages'],
    membershipAttendanceThreshold: dto.membershipAttendanceThreshold,
    growthMilestones: dto.growthMilestones,
    careGroupCategories: dto.careGroupCategories,
    careGroupCategoryCodes: dto.careGroupCategoryCodes,
    cgMinMembers: dto.cgMinMembers,
    cgMaxMembers: dto.cgMaxMembers,
    cgGeneralInfo: dto.cgGeneralInfo,
    cgRoleJobdesk: dto.cgRoleJobdesk,
    defaultPengurusJobdesk: dto.defaultPengurusJobdesk,
    memberRoles: dto.memberRoles,
    cgGrowthTiers: dto.cgGrowthTiers,
    invitationTiers: dto.invitationTiers,
    readingTiers: dto.readingTiers,
    roleProgressionStages: dto.roleProgressionStages,
    cgRoleToStageId: dto.cgRoleToStageId,
    faithfulJourneys: dto.faithfulJourneys,
    sdaRoles: dto.sdaRoles,
    pelayananRoles: dto.pelayananRoles,
    presensiPelayananGroups: dto.presensiPelayananGroups,
    presensiPelayananList: dto.presensiPelayananList,
    eventCategories: dto.eventCategories,
    prayerCategories: dto.prayerCategories,
    churchContacts: dto.churchContacts,
  }
}
