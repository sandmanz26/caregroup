import type {
  GrowthDates,
  GrowthMilestone,
  Invitation,
  JourneyProgress,
  OtherTraining,
} from '../types'

export type MyJourney = JourneyProgress

export interface MyGrowth {
  milestones: GrowthMilestone[]
  growthDates: GrowthDates
  otherTrainings: OtherTraining[]
}

export type MyInvitation = Invitation
