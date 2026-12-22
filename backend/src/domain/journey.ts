import { CG_ROLE_TO_STAGE_ID, ROLE_PROGRESSION_STAGES } from './reference-data.js'
import {
  JOURNEY_TIERS,
  computeReadingStats,
  computeTierStats,
  type TierStats,
} from './tiers.js'
import type { DateString } from './date.js'

export interface TierJourneyProgress {
  stats: TierStats
  pct: number
  meta: string
  total: number
}

export interface FruitfulJourneyProgress {
  stageIndex: number
  pct: number
  meta: string
}

export interface JourneyProgress {
  rooted: TierJourneyProgress
  branching: TierJourneyProgress
  growing: TierJourneyProgress
  fruitful: FruitfulJourneyProgress
}

function fromTier(stats: TierStats, unit: string): TierJourneyProgress {
  const next = stats.nextTier
  const label = stats.currentTier ? stats.currentTier.label : 'Belum dimulai'
  const pct = next ? Math.min(100, Math.round((stats.nextTierCount / next.threshold) * 100)) : 100
  const meta = next ? `${label} · ${stats.nextTierCount}/${next.threshold} ${unit}` : `${label} ✓`
  return { stats, pct, meta, total: stats.totalAllTime }
}

const UNIT = { rooted: 'hari', branching: 'orang', growing: 'kali hadir' } as const

export interface JourneyInput {
  /** Meetings of the user's Care Group with attendance map already normalized. */
  meetings: readonly { date: DateString; attendance: Record<string, boolean> }[]
  memberId: string | null
  /** The user's CG member role (e.g. 'Anggota', 'Leader'); null when they have no CG membership. */
  memberRole: string | null
  readingDates: readonly DateString[]
  invitationDates: readonly DateString[]
  todayStr: DateString
}

/**
 * Progress of the four "Faithful Journey"s for a user. Pure computation over already-fetched data;
 * thresholds/windows follow the existing ladders.
 */
export function computeJourneyProgress(input: JourneyInput): JourneyProgress {
  const reading = computeReadingStats(input.readingDates, input.todayStr)
  const attended: DateString[] =
    input.memberId !== null
      ? input.meetings.filter((m) => input.memberId !== null && m.attendance[input.memberId]).map((m) => m.date)
      : []
  const growing = computeTierStats(attended, JOURNEY_TIERS.growing, input.todayStr)
  const branching = computeTierStats(input.invitationDates, JOURNEY_TIERS.branching, input.todayStr)

  const stageId = (input.memberRole && CG_ROLE_TO_STAGE_ID[input.memberRole]) || 'member'
  const stageIndex = Math.max(
    0,
    ROLE_PROGRESSION_STAGES.findIndex((stage) => stage.id === stageId),
  )
  const stage = ROLE_PROGRESSION_STAGES[stageIndex]

  return {
    rooted: fromTier(reading, UNIT.rooted),
    branching: fromTier(branching, UNIT.branching),
    growing: fromTier(growing, UNIT.growing),
    fruitful: {
      stageIndex,
      pct: Math.round((stageIndex / (ROLE_PROGRESSION_STAGES.length - 1)) * 100),
      meta: `Tahap ${stageIndex + 1} dari ${ROLE_PROGRESSION_STAGES.length} · ${stage ? stage.label : ''}`,
    },
  }
}
