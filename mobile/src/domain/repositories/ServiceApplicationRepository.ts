import type { ServiceApplication, SdaRoleId } from '../types'

export interface CreateServiceApplicationInput {
  roleId: SdaRoleId
  reason: string
  availability: string
}

export interface ServiceApplicationRepository {
  listApplications(): Promise<ServiceApplication[]>
  submitApplication(input: CreateServiceApplicationInput): Promise<ServiceApplication>
  setReviewed(id: string, reviewed: boolean): Promise<ServiceApplication>
}
