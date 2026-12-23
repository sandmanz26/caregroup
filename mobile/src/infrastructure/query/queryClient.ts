import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query'
import { AppState } from 'react-native'
import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network'
import { ApiError } from '@/infrastructure/api/errors'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 24 * 60 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiError) {
          if (error.status !== undefined && error.status >= 400 && error.status < 500) return false
          if (error.code === 'VALIDATION_ERROR') return false
        }
        return failureCount < 1
      },
    },
    mutations: {
      retry: false,
    },
  },
})

let integrationInstalled = false

function isOnlineState(state: { isConnected?: boolean | null; isInternetReachable?: boolean | null } | null | undefined): boolean {
  if (!state) return true
  if (state.isConnected === false) return false
  if (state.isInternetReachable === false) return false
  return true
}

/** Connects React Query focus/online state to React Native AppState and expo-network. */
export function setupQueryIntegration(): void {
  if (integrationInstalled) return
  integrationInstalled = true

  focusManager.setEventListener((handleFocus) => {
    const subscription = AppState.addEventListener('change', (state) => {
      handleFocus(state === 'active')
    })
    return () => subscription.remove()
  })

  onlineManager.setEventListener((setOnline) => {
    const subscription = addNetworkStateListener((state) => setOnline(isOnlineState(state)))
    return () => subscription.remove()
  })

  void getNetworkStateAsync()
    .then((state) => onlineManager.setOnline(isOnlineState(state)))
    .catch(() => undefined)
}
