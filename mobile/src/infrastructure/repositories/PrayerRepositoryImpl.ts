import type { CreatePrayerInput, PrayResult, PrayerRepository } from '@/domain/repositories/PrayerRepository'
import { apiClient } from '@/infrastructure/api/client'
import {
  createPrayerRequestSchema,
  prayResultSchema,
  prayerListSchema,
  prayerSchema,
} from '@/infrastructure/api/dto/prayer'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import { toPrayer } from '@/infrastructure/api/mappers/contentMapper'

export const prayerRepository: PrayerRepository = {
  async listPrayers() {
    const response = await apiClient.get('/prayers')
    const data = parseApiResponse(prayerListSchema, response.data)
    return data.map(toPrayer)
  },

  async createPrayer(input: CreatePrayerInput) {
    const payload = parseApiInput(createPrayerRequestSchema, input)
    const response = await apiClient.post('/prayers', payload)
    const data = parseApiResponse(prayerSchema, response.data)
    return toPrayer(data)
  },

  async pray(id: string): Promise<PrayResult> {
    const response = await apiClient.post(`/prayers/${encodeURIComponent(id)}/pray`)
    return parseApiResponse(prayResultSchema, response.data)
  },
}
