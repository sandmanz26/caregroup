import { cgGrowthTiers, cgRoleToStageId, invitationTiers, roleProgressionStages } from '../data/seed'
import type { DateString, DomainState, Event, JourneyProgress, MilestoneId, TierJourneyProgress, TierStats, User } from '../types'
import { TODAY } from './date'
import { computeReadingStats } from './reading'
import { selectMyCareGroup } from './selectors'
import { computeTierStats } from './tiers'

const UNIT = { rooted: 'hari', branching: 'orang', growing: 'kali hadir' } as const

function fromTier(stats: TierStats, unit: string): TierJourneyProgress {
  const next = stats.nextTier
  const label = stats.currentTier ? stats.currentTier.label : 'Belum dimulai'
  const pct = next ? Math.min(100, Math.round((stats.nextTierCount / next.threshold) * 100)) : 100
  const meta = next ? `${label} · ${stats.nextTierCount}/${next.threshold} ${unit}` : `${label} ✓`
  return { stats, pct, meta, total: stats.totalAllTime }
}

/**
 * Progress of the four "Faithful Journey"s for a user. Tier thresholds & windows use the existing
 * ladders; only the terms, imagery and "Berbuah" (role stage) are new.
 */
export function computeJourneyProgress(
  state: Pick<DomainState, 'careGroups' | 'bibleReadingCheckins' | 'invitations'>,
  user: User,
  todayStr: DateString = TODAY,
): JourneyProgress {
  const myCareGroup = selectMyCareGroup(state, user)
  const reading = computeReadingStats(state.bibleReadingCheckins, user.id, todayStr)
  const attended: DateString[] =
    myCareGroup && user.memberId
      ? myCareGroup.meetings.filter((m) => m.attendance[user.memberId as string]).map((m) => m.date)
      : []
  const growing = computeTierStats(attended, cgGrowthTiers, todayStr)
  const branching = computeTierStats(
    state.invitations.filter((i) => i.memberId === user.memberId).map((i) => i.date),
    invitationTiers,
    todayStr,
  )
  const myRole = myCareGroup?.members.find((m) => m.id === user.memberId)?.role
  const stageId = (myRole && cgRoleToStageId[myRole]) || 'member'
  const stageIndex = Math.max(0, roleProgressionStages.findIndex((s) => s.id === stageId))
  const stage = roleProgressionStages[stageIndex]

  return {
    rooted: fromTier(reading, UNIT.rooted),
    branching: fromTier(branching, UNIT.branching),
    growing: fromTier(growing, UNIT.growing),
    fruitful: {
      stageIndex,
      pct: Math.round((stageIndex / (roleProgressionStages.length - 1)) * 100),
      meta: `Tahap ${stageIndex + 1} dari ${roleProgressionStages.length} · ${stage ? stage.label : ''}`,
    },
  }
}

/** Earliest upcoming event that grants a Shema Growth milestone, if any. */
export function nextMilestoneEvent(events: readonly Event[], milestoneId: MilestoneId, todayStr: DateString = TODAY): Event | undefined {
  return events
    .filter((e) => e.milestoneId === milestoneId && e.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date))[0]
}
