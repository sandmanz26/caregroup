import { describe, expect, it } from 'vitest'
import { shiftDate } from '../src/domain/date.js'
import { computeJourneyProgress } from '../src/domain/journey.js'
import { nextPromotionRole } from '../src/domain/promotion.js'
import {
  CG_GROWTH_TIERS,
  READING_TIERS,
} from '../src/domain/reference-data.js'
import {
  computeReadingStats,
  computeTierStats,
  summarizeTierCoverage,
} from '../src/domain/tiers.js'

const TODAY = '2026-08-13'
const consecutive = (days: number) => Array.from({ length: days }, (_, i) => shiftDate(TODAY, -i))

describe('tier ladder engine', () => {
  it('finds the strongest tier and the next tier to pursue', () => {
    const reading = computeReadingStats(consecutive(25), TODAY)
    expect(reading.currentTier?.label).toBe('Mulai Berakar')
    expect(reading.nextTier?.label).toBe('Berakar')
    expect(reading.nextTierCount).toBe(25)
    expect(reading.readToday).toBe(true)

    const eighty = computeReadingStats(consecutive(80), TODAY)
    expect(eighty.currentTier?.label).toBe('Berakar')
    expect(eighty.currentTier?.color).toBe('kuning')
    expect(eighty.nextTier?.threshold).toBe(90)
  })

  it('returns no tier and points at the lowest one when below every threshold', () => {
    const stats = computeTierStats(consecutive(2), CG_GROWTH_TIERS, TODAY)
    expect(stats.currentTier).toBeNull()
    expect(stats.nextTier?.id).toBe('mulai')
    expect(stats.nextTierCount).toBe(2)
  })

  it('ignores future dates and duplicates in window counts', () => {
    const dates = ['2026-08-14', '2026-08-13', '2026-08-13', '2026-08-13', '2026-08-12']
    const stats = computeTierStats(dates, READING_TIERS, TODAY)
    expect(stats.totalAllTime).toBe(5)
    expect(stats.nextTierCount).toBe(2)
  })

  it('summarizes coverage, excluding members without a data source from the denominator', () => {
    const members = [
      { id: 'a', dates: consecutive(4) as string[] | null },
      { id: 'b', dates: [] as string[] | null },
      { id: 'c', dates: null as string[] | null },
    ]
    const coverage = summarizeTierCoverage(members, CG_GROWTH_TIERS, (m) => m.dates, TODAY)
    expect(coverage.eligible).toBe(2)
    expect(coverage.atLeastOne).toBe(1)
    expect(coverage.counts.mulai).toBe(1)
  })
})

describe('Faithful Journey', () => {
  it('ranks a member with 5 reading days and 2 CG attendances', () => {
    const progress = computeJourneyProgress({
      meetings: [
        { date: '2026-07-16', attendance: { m3: true } },
        { date: '2026-07-30', attendance: { m3: false } },
        { date: '2026-08-09', attendance: { m3: true } },
      ],
      memberId: 'm3',
      memberRole: 'Anggota',
      readingDates: consecutive(5),
      invitationDates: [],
      todayStr: TODAY,
    })
    expect(progress.rooted.meta).toBe('Belum dimulai · 5/25 hari')
    expect(progress.rooted.pct).toBe(20)
    expect(progress.branching.meta).toBe('Belum dimulai · 0/2 orang')
    expect(progress.growing.meta).toBe('Belum dimulai · 2/4 kali hadir')
    expect(progress.fruitful.meta).toBe('Tahap 2 dari 6 · Member Aktif')
  })

  it('places a coach without a CG at stage 1', () => {
    const progress = computeJourneyProgress({
      meetings: [],
      memberId: null,
      memberRole: null,
      readingDates: [],
      invitationDates: [],
      todayStr: TODAY,
    })
    expect(progress.fruitful.stageIndex).toBe(0)
    expect(progress.fruitful.meta).toBe('Tahap 1 dari 6 · Member')
  })
})

describe('promotion ladder', () => {
  it('only offers the single next stage', () => {
    expect(nextPromotionRole('Anggota Baru')).toBe('Pengurus CG')
    expect(nextPromotionRole('Anggota')).toBe('Pengurus CG')
    expect(nextPromotionRole('Pengurus CG')).toBe('Calon Leader')
    expect(nextPromotionRole('Calon Leader')).toBe('Kandidat Leader')
    expect(nextPromotionRole('Kandidat Leader')).toBeNull()
    expect(nextPromotionRole('Leader')).toBeNull()
  })
})
