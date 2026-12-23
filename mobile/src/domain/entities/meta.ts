import type {
  CareGroupCategory,
  ContactInfo,
  EventCategory,
  FaithfulJourney,
  GrowthMilestone,
  JourneyStage,
  MemberRole,
  PrayerCategory,
  PresensiPelayananGroup,
  Role,
  RoleStage,
  RoleStageId,
  SdaRole,
  Tier,
} from '../types'

export interface CgGeneralInfo {
  definition: string
  capacityRule: string
  namingRule: string
  registrationSteps: string[]
  trainingScheduleNote: string
}

export interface CgRoleJobdesk {
  role: string
  desc: string
}

export interface AppMeta {
  today: string
  roleLabels: Record<Role, string>
  journeyStages: JourneyStage[]
  membershipAttendanceThreshold: number
  growthMilestones: GrowthMilestone[]
  careGroupCategories: CareGroupCategory[]
  careGroupCategoryCodes: Record<CareGroupCategory, string>
  cgMinMembers: number
  cgMaxMembers: number
  cgGeneralInfo: CgGeneralInfo
  cgRoleJobdesk: CgRoleJobdesk[]
  defaultPengurusJobdesk: string[]
  memberRoles: MemberRole[]
  cgGrowthTiers: Tier[]
  invitationTiers: Tier[]
  readingTiers: Tier[]
  roleProgressionStages: RoleStage[]
  cgRoleToStageId: Record<MemberRole, RoleStageId>
  faithfulJourneys: FaithfulJourney[]
  sdaRoles: SdaRole[]
  pelayananRoles: SdaRole[]
  presensiPelayananGroups: PresensiPelayananGroup[]
  presensiPelayananList: string[]
  eventCategories: EventCategory[]
  prayerCategories: PrayerCategory[]
  churchContacts: ContactInfo[]
}
