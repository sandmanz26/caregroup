import type { PendingRegistration, Role } from '../types'
import type { CreatedUserResult, ManagedUser } from '../entities/user'

export interface CreateUserInput {
  name: string
  phone: string
  role: Role
  careGroupId?: string | null
}

export interface UserRepository {
  listUsers(role?: Role): Promise<ManagedUser[]>
  listPendingRegistrations(): Promise<PendingRegistration[]>
  createUser(input: CreateUserInput): Promise<CreatedUserResult>
  approvePendingRegistration(id: string, careGroupId: string): Promise<CreatedUserResult>
  rejectPendingRegistration(id: string): Promise<void>
}
