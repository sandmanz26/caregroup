import { journeyStages } from '../data/seed'
import type { DateString, JourneyStageId, Member } from '../types'
import { daysUntilBirthday, TODAY } from './date'

export const UPCOMING_BIRTHDAY_DAYS = 30

export interface UpcomingBirthday {
  member: Member
  daysUntil: number
}

/** Members whose birthday falls within the next `withinDays` days (today included), soonest first. */
export function upcomingBirthdays(
  members: readonly Member[],
  todayStr: DateString = TODAY,
  withinDays: number = UPCOMING_BIRTHDAY_DAYS,
): UpcomingBirthday[] {
  return members
    .filter((m) => m.birthDate)
    .map((member) => ({ member, daysUntil: daysUntilBirthday(member.birthDate ?? '', todayStr) }))
    .filter((x) => x.daysUntil <= withinDays)
    .sort((a, b) => a.daysUntil - b.daysUntil)
}

/** True once a journey stage is "Member Care Group" (id 'active') or beyond. Unknown stages are not members. */
export function isMemberStage(stageId: JourneyStageId | string | null | undefined): boolean {
  const stage = journeyStages.findIndex((s) => s.id === stageId)
  const member = journeyStages.findIndex((s) => s.id === 'active')
  return stage >= 0 && stage >= member
}
