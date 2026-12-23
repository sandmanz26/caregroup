import { create } from 'zustand'
import type { AuthenticatedUser } from '@/domain/entities/auth'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'
export type LogoutReason = 'idle' | 'expired' | null

interface AuthState {
  status: AuthStatus
  hydrated: boolean
  user: AuthenticatedUser | null
  logoutReason: LogoutReason
  setHydrated: () => void
  setAuthenticated: (user: AuthenticatedUser) => void
  setUnauthenticated: (reason?: LogoutReason) => void
  updateUser: (user: AuthenticatedUser) => void
}

/** Client-side session/UI state only; server data lives in TanStack Query. */
export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  hydrated: false,
  user: null,
  logoutReason: null,
  setHydrated: () => set({ hydrated: true }),
  setAuthenticated: (user) =>
    set({
      status: 'authenticated',
      hydrated: true,
      user,
      logoutReason: null,
    }),
  setUnauthenticated: (reason = null) =>
    set({
      status: 'unauthenticated',
      hydrated: true,
      user: null,
      logoutReason: reason,
    }),
  updateUser: (user) =>
    set((state) => ({
      user: state.status === 'authenticated' ? user : state.user,
    })),
}))
