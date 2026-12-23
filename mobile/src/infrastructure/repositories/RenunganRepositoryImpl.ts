import type { Comment } from '@/domain/types'
import type {
  RenunganCheckinResult,
  RenunganLikeResult,
  RenunganRepository,
} from '@/domain/repositories/RenunganRepository'
import { apiClient } from '@/infrastructure/api/client'
import {
  createCommentRequestSchema,
  renunganCommentSchema,
  renunganCheckinResultSchema,
  renunganLikeResultSchema,
  renunganListSchema,
  renunganSchema,
} from '@/infrastructure/api/dto/renungan'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import { toRenungan, toRenunganComment } from '@/infrastructure/api/mappers/contentMapper'

export const renunganRepository: RenunganRepository = {
  async listRenungan() {
    const response = await apiClient.get('/renungan')
    const data = parseApiResponse(renunganListSchema, response.data)
    return data.map(toRenungan)
  },

  async getDetail(id: string) {
    const response = await apiClient.get(`/renungan/${encodeURIComponent(id)}`)
    const data = parseApiResponse(renunganSchema, response.data)
    return toRenungan(data)
  },

  async toggleLike(id: string): Promise<RenunganLikeResult> {
    const response = await apiClient.post(`/renungan/${encodeURIComponent(id)}/like`)
    return parseApiResponse(renunganLikeResultSchema, response.data)
  },

  async addComment(id: string, text: string): Promise<Comment> {
    const payload = parseApiInput(createCommentRequestSchema, { text })
    const response = await apiClient.post(`/renungan/${encodeURIComponent(id)}/comments`, payload)
    const data = parseApiResponse(renunganCommentSchema, response.data)
    return toRenunganComment(data)
  },

  async checkin(id: string): Promise<RenunganCheckinResult> {
    const response = await apiClient.post(`/renungan/${encodeURIComponent(id)}/checkin`)
    return parseApiResponse(renunganCheckinResultSchema, response.data)
  },
}
