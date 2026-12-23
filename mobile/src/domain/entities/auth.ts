import type { User } from '../types'

/**
 * Signed-in user returned by the backend (`/auth/me`, login, refresh, PATCH /users/me).
 * Extends the mobile-facing `User` with the member profile fields the server exposes top-level.
 */
export interface AuthenticatedUser extends User {
  username?: string
  address?: string | null
  university?: string | null
  birthDate?: string | null
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
  refreshExpiresAt?: string
}

export interface AuthSession {
  user: AuthenticatedUser
  tokens: AuthTokens
}

export interface LoginInput {
  phone: string
  password: string
}

export interface RegisterInput {
  name: string
  phone: string
}

export interface UpdateProfileInput {
  name?: string
  address?: string | null
  university?: string | null
  birthDate?: string | null
}

export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
}
