import type { Announcement } from '../types'

export interface AnnouncementRepository {
  listAnnouncements(): Promise<Announcement[]>
}
