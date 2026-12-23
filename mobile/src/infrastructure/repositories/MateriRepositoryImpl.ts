import type { Materi } from '@/domain/types'
import type { CreateMateriInput, MateriRepository } from '@/domain/repositories/MateriRepository'
import { apiClient } from '@/infrastructure/api/client'
import { createMateriRequestSchema, materiListSchema, materiSchema } from '@/infrastructure/api/dto/materi'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import { toMateri } from '@/infrastructure/api/mappers/contentMapper'

export const materiRepository: MateriRepository = {
  async listMateri(): Promise<Materi[]> {
    const response = await apiClient.get('/materi')
    const data = parseApiResponse(materiListSchema, response.data)
    return data.map(toMateri)
  },

  async createMateri(input: CreateMateriInput) {
    const payload = parseApiInput(createMateriRequestSchema, input)
    const response = await apiClient.post('/materi', payload)
    const data = parseApiResponse(materiSchema, response.data)
    return toMateri(data)
  },
}
