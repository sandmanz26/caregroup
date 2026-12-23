import type { Announcement } from '@/domain/types'
import type { AnnouncementRepository } from '@/domain/repositories/AnnouncementRepository'
import { apiClient } from '@/infrastructure/api/client'
import { announcementsSchema } from '@/infrastructure/api/dto/announcement'
import { parseApiResponse } from '@/infrastructure/api/errors'
import { toAnnouncement } from '@/infrastructure/api/mappers/contentMapper'

export const announcementRepository: AnnouncementRepository = {
  async listAnnouncements(): Promise<Announcement[]> {
    const response = await apiClient.get('/announcements')
    const data = parseApiResponse(announcementsSchema, response.data)
    return data.map(toAnnouncement)
  },
}
