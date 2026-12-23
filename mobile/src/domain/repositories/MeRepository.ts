import type { MyGrowth, MyInvitation, MyJourney } from '../entities/me'

export interface MeRepository {
  getJourney(): Promise<MyJourney>
  getGrowth(): Promise<MyGrowth>
  getInvitations(): Promise<MyInvitation[]>
  createInvitation(invitedName: string): Promise<MyInvitation>
}
