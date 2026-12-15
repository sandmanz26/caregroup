import type { DateString, Tier, TierStats } from '../types'
import { daysBetween, TODAY } from './date'

/**
 * Generic rolling-window achievement ladder: tiers must be ordered strongest-first.
 * A member holds the strongest tier whose window-count meets its threshold.
 * Each distinct date counts once; dates in the future never count.
 */
export function computeTierStats(
  dates: readonly DateString[],
  tiers: readonly Tier[],
  todayStr: DateString = TODAY,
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
    currentIndex > 0 ? (tiers[currentIndex - 1] ?? null) : currentIndex === -1 ? (tiers[tiers.length - 1] ?? null) : null
  const nextTierCount = nextTier ? countInWindow(nextTier.windowDays) : 0

  return { totalAllTime, currentTier, nextTier, nextTierCount }
}

/** Human label for a tier window ("sebulan", "3 bulan", ...). */
export function windowLabel(days: number): string {
  if (days === 30) return 'sebulan'
  if (days === 90) return '3 bulan'
  if (days === 180) return '6 bulan'
  if (days === 365) return '1 tahun'
  if (days === 1095) return '3 tahun'
  return `${days} hari`
}
