import type { CreateServiceApplicationInput, ServiceApplicationRepository } from '@/domain/repositories/ServiceApplicationRepository'
import { apiClient } from '@/infrastructure/api/client'
import {
  createServiceApplicationRequestSchema,
  serviceApplicationListSchema,
  serviceApplicationSchema,
  updateReviewedRequestSchema,
} from '@/infrastructure/api/dto/serviceApplication'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import { toServiceApplication } from '@/infrastructure/api/mappers/moduleMapper'

export const serviceApplicationRepository: ServiceApplicationRepository = {
  async listApplications() {
    const response = await apiClient.get('/service-applications', { params: { pageSize: 100 } })
    const data = parseApiResponse(serviceApplicationListSchema, response.data)
    return data.map(toServiceApplication)
  },

  async submitApplication(input: CreateServiceApplicationInput) {
    const payload = parseApiInput(createServiceApplicationRequestSchema, input)
    const response = await apiClient.post('/service-applications', payload)
    const data = parseApiResponse(serviceApplicationSchema, response.data)
    return toServiceApplication(data)
  },

  async setReviewed(id: string, reviewed: boolean) {
    const payload = parseApiInput(updateReviewedRequestSchema, { reviewed })
    const response = await apiClient.patch(`/service-applications/${encodeURIComponent(id)}/reviewed`, payload)
    const data = parseApiResponse(serviceApplicationSchema, response.data)
    return toServiceApplication(data)
  },
}
