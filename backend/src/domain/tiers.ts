import { daysBetween, type DateString } from './date.js'
import { CG_GROWTH_TIERS, INVITATION_TIERS, READING_TIERS, type Tier } from './reference-data.js'

export interface TierStats {
  totalAllTime: number
  currentTier: Tier | null
  nextTier: Tier | null
  nextTierCount: number
}

/**
 * Generic rolling-window achievement ladder. `tiers` must be ordered strongest-first. A member
 * holds the strongest tier whose window-count meets its threshold. Dates in the future never count.
 */
export function computeTierStats(
  dates: readonly DateString[],
  tiers: readonly Tier[],
  todayStr: DateString,
): TierStats {
  const distinct = [...new Set(dates)]
  const totalAllTime = dates.length
  const ages = distinct.map((d) => daysBetween(d, todayStr))

  function countInWindow(days: number): number {
    let count = 0
    for (const age of ages) if (age >= 0 && age < days) count++
    return count
  }

  let currentTier: Tier | null = null
  let currentIndex = -1
  for (let i = 0; i < tiers.length; i++) {
    const tier = tiers[i]
    if (tier && countInWindow(tier.windowDays) >= tier.threshold) {
      currentTier = tier
      currentIndex = i
      break
    }
  }

  const nextTier: Tier | null =
    currentIndex > 0
      ? (tiers[currentIndex - 1] ?? null)
      : currentIndex === -1
        ? (tiers[tiers.length - 1] ?? null)
        : null
  const nextTierCount = nextTier ? countInWindow(nextTier.windowDays) : 0

  return { totalAllTime, currentTier, nextTier, nextTierCount }
}

export function computeReadingStats(dates: readonly DateString[], todayStr: DateString) {
  return {
    ...computeTierStats(dates, READING_TIERS, todayStr),
    readToday: dates.includes(todayStr),
  }
}

export function windowLabel(days: number): string {
  if (days === 30) return 'sebulan'
  if (days === 90) return '3 bulan'
  if (days === 180) return '6 bulan'
  if (days === 365) return '1 tahun'
  if (days === 1095) return '3 tahun'
  return `${days} hari`
}

export interface TierCoverage {
  eligible: number
  atLeastOne: number
  counts: Record<string, number>
}

/**
 * How many members currently hold each tier, plus how many reached at least the lowest one.
 * `getDates` returning null means "no data source for this member" (excluded from the denominator).
 */
export function summarizeTierCoverage<M>(
  members: readonly M[],
  tiers: readonly Tier[],
  getDates: (member: M) => readonly DateString[] | null,
  todayStr: DateString,
): TierCoverage {
  let eligible = 0
  let atLeastOne = 0
  const counts: Record<string, number> = Object.fromEntries(tiers.map((t) => [t.id, 0]))
  for (const member of members) {
    const dates = getDates(member)
    if (dates === null) continue
    eligible++
    const stats = computeTierStats(dates, tiers, todayStr)
    if (stats.currentTier) {
      atLeastOne++
      counts[stats.currentTier.id] = (counts[stats.currentTier.id] ?? 0) + 1
    }
  }
  return { eligible, atLeastOne, counts }
}

export const JOURNEY_TIERS = {
  rooted: READING_TIERS,
  branching: INVITATION_TIERS,
  growing: CG_GROWTH_TIERS,
} as const
