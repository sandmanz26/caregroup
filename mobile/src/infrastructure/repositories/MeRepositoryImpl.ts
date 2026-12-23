import type { MyGrowth, MyInvitation, MyJourney } from '@/domain/entities/me'
import type { MeRepository } from '@/domain/repositories/MeRepository'
import { apiClient } from '@/infrastructure/api/client'
import { createInvitationRequestSchema, growthSchema, invitationSchema, invitationsSchema, journeySchema } from '@/infrastructure/api/dto/me'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import { toMyGrowth, toMyInvitation, toMyJourney } from '@/infrastructure/api/mappers/meMapper'

export const meRepository: MeRepository = {
  async getJourney(): Promise<MyJourney> {
    const response = await apiClient.get('/me/journey')
    const data = parseApiResponse(journeySchema, response.data)
    return toMyJourney(data)
  },

  async getGrowth(): Promise<MyGrowth> {
    const response = await apiClient.get('/me/growth')
    const data = parseApiResponse(growthSchema, response.data)
    return toMyGrowth(data)
  },

  async getInvitations(): Promise<MyInvitation[]> {
    const response = await apiClient.get('/me/invitations')
    const data = parseApiResponse(invitationsSchema, response.data)
    return data.map(toMyInvitation)
  },

  async createInvitation(invitedName: string): Promise<MyInvitation> {
    const payload = parseApiInput(createInvitationRequestSchema, { invitedName })
    const response = await apiClient.post('/me/invitations', payload)
    const data = parseApiResponse(invitationSchema, response.data)
    return toMyInvitation(data)
  },
}
