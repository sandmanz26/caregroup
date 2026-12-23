import type { Account } from '../types'

export interface ManagedUser extends Account {
  isActive?: boolean
  createdAt?: string
}

export interface CreatedUserResult {
  user: ManagedUser
  temporaryPassword: string
}
