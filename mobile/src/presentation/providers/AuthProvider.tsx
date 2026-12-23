import { useEffect, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore, type LogoutReason } from '@/application/auth/authStore'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { setUnauthorizedHandler } from '@/infrastructure/api/client'
import { ApiError } from '@/infrastructure/api/errors'
import { AUTH_SESSION_POLICY } from '@/infrastructure/config/authPolicy'
import { log } from '@/platform/log'

/**
 * Restores the encrypted session on launch (offline-first: cached user is usable immediately,
 * then revalidated with /auth/me when online) and enforces the idle/max-age policy.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { authRepository: repository, sessionStore } = useAppServices()
  const queryClient = useQueryClient()
  const setHydrated = useAuthStore((state) => state.setHydrated)
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated)
  const setUnauthenticated = useAuthStore((state) => state.setUnauthenticated)
  const updateUser = useAuthStore((state) => state.updateUser)

  useEffect(() => {
    let cancelled = false

    const clearSession = async (reason: LogoutReason) => {
      await sessionStore.clear()
      queryClient.clear()
      if (!cancelled) setUnauthenticated(reason)
    }

    setUnauthorizedHandler(() => {
      void clearSession('expired')
    })

    void (async () => {
      try {
        const stored = await sessionStore.load()
        if (cancelled) return
        if (!stored) {
          setUnauthenticated(null)
          return
        }
        if (sessionStore.isExpired(stored, Date.now())) {
          await clearSession('idle')
          return
        }
        // Use the cached user immediately so offline launches stay usable.
        setAuthenticated(stored.user)

        try {
          const user = await repository.me()
          if (cancelled) return
          await sessionStore.updateUser(user)
          updateUser(user)
        } catch (error) {
          if (cancelled) return
          if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
            await clearSession('expired')
          } else {
            log.warn('auth revalidate skipped (offline or server unavailable)', error)
          }
        }
      } catch (error) {
        log.error('auth hydrate failed', error)
        if (!cancelled) setUnauthenticated(null)
      } finally {
        if (!cancelled) setHydrated()
      }
    })()

    const appSub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') {
        if (useAuthStore.getState().status === 'authenticated') {
          void sessionStore.touch(Date.now(), { force: true })
        }
        return
      }
      void (async () => {
        if (useAuthStore.getState().status !== 'authenticated') return
        const stored = await sessionStore.load()
        if (!stored) return
        const now = Date.now()
        if (sessionStore.isExpired(stored, now)) {
          await clearSession('idle')
          return
        }
        await sessionStore.touch(now)
      })()
    })

    const heartbeat = setInterval(() => {
      if (AppState.currentState === 'active' && useAuthStore.getState().status === 'authenticated') {
        void sessionStore.touch(Date.now())
      }
    }, AUTH_SESSION_POLICY.touchIntervalMs)

    return () => {
      cancelled = true
      setUnauthorizedHandler(null)
      appSub.remove()
      clearInterval(heartbeat)
    }
  }, [queryClient, repository, sessionStore, setAuthenticated, setHydrated, setUnauthenticated, updateUser])

  return <>{children}</>
}
