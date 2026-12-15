import { addNetworkStateListener, getNetworkStateAsync, useNetworkState, type NetworkState } from 'expo-network'

/**
 * Connectivity is "online" unless the OS positively says otherwise: `null`/`undefined` (unknown,
 * e.g. right at launch) must not flash an offline banner.
 */
export function isOnlineState(state: Pick<NetworkState, 'isConnected' | 'isInternetReachable'> | null | undefined): boolean {
  if (!state) return true
  if (state.isConnected === false) return false
  if (state.isInternetReachable === false) return false
  return true
}

/** Reactive online flag for components. */
export function useOnline(): boolean {
  return isOnlineState(useNetworkState())
}

/** One-shot check for non-React code (actions, sync). Unknown/failed lookups count as online. */
export async function isOnlineNow(): Promise<boolean> {
  try {
    return isOnlineState(await getNetworkStateAsync())
  } catch {
    return true
  }
}

/** Calls `listener(online)` on every connectivity change. Returns an unsubscribe function. */
export function subscribeOnline(listener: (online: boolean) => void): () => void {
  const sub = addNetworkStateListener((state) => listener(isOnlineState(state)))
  return () => sub.remove()
}
