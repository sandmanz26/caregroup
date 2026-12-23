import type { CreateUserInput, UserRepository } from '@/domain/repositories/UserRepository'
import type { Role } from '@/domain/types'
import { apiClient } from '@/infrastructure/api/client'
import {
  approveRegistrationRequestSchema,
  createUserRequestSchema,
  createdUserResultSchema,
  managedUsersListSchema,
  pendingRegistrationListSchema,
} from '@/infrastructure/api/dto/user'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import { toCreatedUserResult, toManagedUser, toPendingRegistration } from '@/infrastructure/api/mappers/userMapper'

export const userRepository: UserRepository = {
  async listUsers(role?: Role) {
    const all = []
    let page = 1
    for (;;) {
      const response = await apiClient.get('/users', {
        params: { page, pageSize: 100, ...(role ? { role } : {}) },
      })
      const data = parseApiResponse(managedUsersListSchema, response.data)
      all.push(...data.map(toManagedUser))
      const meta = (response.data as { meta?: { totalPages?: number } }).meta
      if (!meta?.totalPages || page >= meta.totalPages) break
      page++
    }
    return all
  },

  async listPendingRegistrations() {
    const response = await apiClient.get('/users/pending-registrations')
    const data = parseApiResponse(pendingRegistrationListSchema, response.data)
    return data.map(toPendingRegistration)
  },

  async createUser(input: CreateUserInput) {
    const payload = parseApiInput(createUserRequestSchema, input)
    const response = await apiClient.post('/users', payload)
    const data = parseApiResponse(createdUserResultSchema, response.data)
    return toCreatedUserResult(data)
  },

  async approvePendingRegistration(id: string, careGroupId: string) {
    const payload = parseApiInput(approveRegistrationRequestSchema, { careGroupId })
    const response = await apiClient.post(
      `/users/pending-registrations/${encodeURIComponent(id)}/approve`,
      payload,
    )
    const data = parseApiResponse(createdUserResultSchema, response.data)
    return toCreatedUserResult(data)
  },

  async rejectPendingRegistration(id: string) {
    await apiClient.delete(`/users/pending-registrations/${encodeURIComponent(id)}`)
  },
}
