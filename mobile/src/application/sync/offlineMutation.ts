import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { SyncOutboxEntry } from '@/domain/entities/sync'
import { ApiError } from '@/infrastructure/api/errors'
import { syncStorage } from '@/infrastructure/sync/syncStorage'
import { isOnlineNow } from '@/platform/network'
import { useSyncStore } from './syncStore'
import { triggerSync } from './syncTrigger'

export interface OfflineMutationOptions<TInput, TResult> {
  mutationFn: (input: TInput) => Promise<TResult>
  /** Map a domain input to the backend sync action. Omit for online-only mutations. */
  toSyncEntry?: (input: TInput) => { action: string; args: unknown[] } | null
  /** Optimistically apply the change to the React Query cache when queued offline. */
  optimistic?: (input: TInput, queryClient: QueryClient) => void | Promise<void>
  /** Result returned from `mutateAsync` when the mutation was queued offline. */
  offlineResult?: (input: TInput, queryClient: QueryClient) => TResult
  onSuccess?: (data: TResult, input: TInput) => void | Promise<void>
}

function isNetworkError(error: unknown): boolean {
  return error instanceof ApiError && error.status === undefined
}

export async function enqueueOutboxEntry(entry: {
  action: string
  args: unknown[]
}): Promise<SyncOutboxEntry> {
  const existing = await syncStorage.loadOutbox()
  const id = `ob${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  const next: SyncOutboxEntry = {
    id,
    action: entry.action,
    args: entry.args,
    at: Date.now(),
  }
  const entries = [...existing, next]
  await syncStorage.saveOutbox(entries)
  useSyncStore.getState().setPendingCount(entries.length)
  if (await isOnlineNow()) triggerSync()
  return next
}

/**
 * Wraps a mutation with the offline outbox: when offline (or the request fails because the network
 * is unavailable) the action is queued for `/sync/push`, applied optimistically, and replayed later.
 */
export function useOfflineMutation<TInput, TResult>(options: OfflineMutationOptions<TInput, TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: TInput) => {
      const syncEntry = options.toSyncEntry?.(input) ?? null
      if (!syncEntry) return options.mutationFn(input)

      const queueOffline = async (): Promise<TResult> => {
        await enqueueOutboxEntry(syncEntry)
        await options.optimistic?.(input, queryClient)
        return options.offlineResult ? options.offlineResult(input, queryClient) : (undefined as TResult)
      }

      if (!(await isOnlineNow())) return queueOffline()
      try {
        return await options.mutationFn(input)
      } catch (error) {
        if (isNetworkError(error)) return queueOffline()
        throw error
      }
    },
    onSuccess: options.onSuccess
      ? (data, input) => options.onSuccess!(data, input)
      : undefined,
  })
}
