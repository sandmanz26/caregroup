import { readingTiers } from '../data/seed'
import type { BibleReadingCheckin, DateString, ReadingStats } from '../types'
import { TODAY } from './date'
import { computeTierStats } from './tiers'

export function computeReadingStats(
  checkins: readonly BibleReadingCheckin[],
  userId: string,
  todayStr: DateString = TODAY,
): ReadingStats {
  const dates = checkins.filter((c) => c.userId === userId).map((c) => c.date)
  return { ...computeTierStats(dates, readingTiers, todayStr), readToday: dates.includes(todayStr) }
}
