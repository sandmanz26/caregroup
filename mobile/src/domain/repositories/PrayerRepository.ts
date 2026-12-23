import type { Prayer, PrayerCategory } from '../types'

export interface CreatePrayerInput {
  text: string
  category: PrayerCategory
  name?: string
  isAnonymous?: boolean
}

export interface PrayResult {
  prayed: boolean
  prayedCount: number
}

export interface PrayerRepository {
  listPrayers(): Promise<Prayer[]>
  createPrayer(input: CreatePrayerInput): Promise<Prayer>
  pray(id: string): Promise<PrayResult>
}
