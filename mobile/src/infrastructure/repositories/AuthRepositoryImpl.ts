import type {
  AuthSession,
  AuthenticatedUser,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '@/domain/entities/auth'
import type { AuthRepository } from '@/domain/repositories/AuthRepository'
import { apiClient } from '@/infrastructure/api/client'
import {
  authResponseSchema,
  changePasswordRequestSchema,
  loginRequestSchema,
  registerRequestSchema,
  updateProfileRequestSchema,
  userDtoSchema,
} from '@/infrastructure/api/dto/auth'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import { toAuthTokens, toAuthenticatedUser } from '@/infrastructure/api/mappers/authMapper'
import { authSessionStorage } from '@/infrastructure/storage/authSessionStorage'

export const authRepository: AuthRepository = {
  async login(input: LoginInput): Promise<AuthSession> {
    const payload = parseApiInput(loginRequestSchema, input)
    const response = await apiClient.post('/auth/login', payload)
    const data = parseApiResponse(authResponseSchema, response.data)
    return {
      user: toAuthenticatedUser(data.user),
      tokens: toAuthTokens(data),
    }
  },

  async register(input: RegisterInput): Promise<void> {
    const payload = parseApiInput(registerRequestSchema, input)
    await apiClient.post('/auth/register', payload)
  },

  async logout(): Promise<void> {
    const session = await authSessionStorage.load()
    await apiClient.post('/auth/logout', session?.tokens.refreshToken ? { refreshToken: session.tokens.refreshToken } : {})
  },

  async me(): Promise<AuthenticatedUser> {
    const response = await apiClient.get('/auth/me')
    const data = parseApiResponse(userDtoSchema, response.data)
    return toAuthenticatedUser(data)
  },

  async updateProfile(input: UpdateProfileInput): Promise<AuthenticatedUser> {
    const payload = parseApiInput(updateProfileRequestSchema, input)
    const response = await apiClient.patch('/users/me', payload)
    const data = parseApiResponse(userDtoSchema, response.data)
    return toAuthenticatedUser(data)
  },

  async changePassword(input: ChangePasswordInput): Promise<void> {
    const payload = parseApiInput(changePasswordRequestSchema, input)
    const session = await authSessionStorage.load()
    await apiClient.post('/auth/change-password', {
      ...payload,
      ...(session?.tokens.refreshToken ? { refreshToken: session.tokens.refreshToken } : {}),
    })
  },
}
