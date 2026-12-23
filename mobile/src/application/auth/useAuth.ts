import { useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  AuthSession,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '@/domain/entities/auth'
import { useAuthStore } from './authStore'
import { useAppServices } from '@/application/services/AppServicesProvider'

export const authQueryKeys = {
  all: ['auth'] as const,
  me: () => [...authQueryKeys.all, 'me'] as const,
}

export function useLoginMutation() {
  const { authRepository: repository, sessionStore } = useAppServices()
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated)

  return useMutation({
    mutationFn: async (input: LoginInput): Promise<AuthSession> => {
      const session = await repository.login(input)
      // Login DTO lacks the member profile fields; enrich from /auth/me without blocking a successful login.
      try {
        const user = await repository.me()
        return { user, tokens: session.tokens }
      } catch {
        return session
      }
    },
    onSuccess: async (session) => {
      await sessionStore.save(session.user, session.tokens)
      setAuthenticated(session.user)
    },
  })
}

export function useRegisterMutation() {
  const { authRepository: repository } = useAppServices()
  return useMutation({
    mutationFn: (input: RegisterInput) => repository.register(input),
  })
}

export function useLogout() {
  const { authRepository: repository, sessionStore } = useAppServices()
  const setUnauthenticated = useAuthStore((state) => state.setUnauthenticated)
  const queryClient = useQueryClient()

  return useCallback(async () => {
    try {
      await repository.logout()
    } catch {
      // Logout must always clear local state even when the server/network is unavailable.
    }
    await sessionStore.clear()
    queryClient.clear()
    setUnauthenticated(null)
  }, [queryClient, repository, sessionStore, setUnauthenticated])
}

export function useUpdateProfileMutation() {
  const { authRepository: repository, sessionStore } = useAppServices()
  const updateUser = useAuthStore((state) => state.updateUser)

  return useMutation({
    mutationFn: (input: UpdateProfileInput) => repository.updateProfile(input),
    onSuccess: async (user) => {
      await sessionStore.updateUser(user)
      updateUser(user)
    },
  })
}

export function useChangePasswordMutation() {
  const { authRepository: repository } = useAppServices()
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => repository.changePassword(input),
  })
}
