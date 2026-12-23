import type { CreatePelayananCheckinInput, PelayananRepository } from '@/domain/repositories/PelayananRepository'
import { apiClient } from '@/infrastructure/api/client'
import {
  createPelayananCheckinRequestSchema,
  pelayananCheckinListSchema,
  pelayananCheckinSchema,
  serviceRecapListSchema,
} from '@/infrastructure/api/dto/pelayanan'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import { toPelayananCheckin, toServiceRecapRole } from '@/infrastructure/api/mappers/moduleMapper'

export const pelayananRepository: PelayananRepository = {
  async myCheckins() {
    const response = await apiClient.get('/pelayanan/checkins/me')
    const data = parseApiResponse(pelayananCheckinListSchema, response.data)
    return data.map(toPelayananCheckin)
  },

  async createCheckin(input: CreatePelayananCheckinInput) {
    const payload = parseApiInput(createPelayananCheckinRequestSchema, input)
    const response = await apiClient.post('/pelayanan/checkins', payload)
    const data = parseApiResponse(pelayananCheckinSchema, response.data)
    return toPelayananCheckin(data)
  },

  async listCheckins() {
    const response = await apiClient.get('/pelayanan/checkins', { params: { pageSize: 100 } })
    const data = parseApiResponse(pelayananCheckinListSchema, response.data)
    return data.map(toPelayananCheckin)
  },

  async recap() {
    const response = await apiClient.get('/pelayanan/recap')
    const data = parseApiResponse(serviceRecapListSchema, response.data)
    return data.map(toServiceRecapRole)
  },
}
