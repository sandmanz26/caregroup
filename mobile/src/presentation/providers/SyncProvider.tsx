import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { useSyncStore } from '@/application/sync/syncStore'
import { registerSyncTrigger } from '@/application/sync/syncTrigger'
import { ApiError } from '@/infrastructure/api/errors'
import { applySnapshotToQueryCache } from '@/infrastructure/sync/syncCache'
import { syncStorage } from '@/infrastructure/sync/syncStorage'
import { log } from '@/platform/log'
import { subscribeOnline } from '@/platform/network'

/**
 * Offline-first sync coordinator:
 * - restores the encrypted snapshot into React Query on launch (usable offline),
 * - pushes any pending outbox entries,
 * - pulls `/sync/pull?since=cursor`, applies the snapshot and persists cursor + snapshot,
 * - clears all cached server data on logout / account change.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { syncService } = useAppServices()
  const queryClient = useQueryClient()
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const syncing = useRef(false)
  const syncedUserId = useRef<string | null>(null)

  useEffect(() => {
    void syncStorage
      .getStorageMode()
      .then((mode) => useSyncStore.getState().setStorageMode(mode))
      .catch(() => undefined)
  }, [])

  const syncNow = useCallback(async () => {
    if (!user || syncing.current) return
    syncing.current = true
    const syncState = useSyncStore.getState()
    syncState.setStatus('syncing')
    try {
      const stored = await syncStorage.load(user.id)
      if (stored?.snapshot) {
        try {
          applySnapshotToQueryCache(queryClient, stored.snapshot)
        } catch (error) {
          log.warn('cached sync snapshot invalid', error)
        }
      }

      const outbox = await syncStorage.loadOutbox()
      useSyncStore.getState().setPendingCount(outbox.length)
      if (outbox.length > 0) {
        const acks = await syncService.push(outbox)
        const done = new Set(acks.filter((ack) => ack.ok || ack.retryable === false).map((ack) => ack.id))
        const remaining = outbox.filter((entry) => !done.has(entry.id))
        await syncStorage.saveOutbox(remaining)
        useSyncStore.getState().setPendingCount(remaining.length)
      }

      const pulled = await syncService.pull(stored?.cursor ?? null)
      let snapshot: unknown = stored?.snapshot ?? null
      for (const change of pulled.changes) {
        if (change.type === 'snapshot') {
          applySnapshotToQueryCache(queryClient, change.data)
          snapshot = change.data
        }
      }
      await syncStorage.save({
        userId: user.id,
        cursor: pulled.cursor,
        snapshot,
        savedAt: Date.now(),
      })
      useSyncStore.getState().setSynced(pulled.cursor, Date.now())
    } catch (error) {
      const apiError = error instanceof ApiError ? error : null
      const offline = !apiError || apiError.status === undefined
      useSyncStore.getState().setStatus(offline ? 'offline' : 'error')
      log.warn('sync failed', error)
    } finally {
      syncing.current = false
    }
  }, [queryClient, syncService, user])

  useEffect(() => registerSyncTrigger(() => { void syncNow() }), [syncNow])

  const clearLocal = useCallback(async () => {
    syncedUserId.current = null
    await syncStorage.clear().catch(() => undefined)
    queryClient.clear()
    useSyncStore.getState().reset()
  }, [queryClient])

  useEffect(() => {
    if (status === 'unauthenticated') {
      void clearLocal()
      return
    }
    if (status !== 'authenticated' || !user) return
    if (syncedUserId.current === user.id) return
    syncedUserId.current = user.id
    void syncNow()
  }, [status, user, syncNow, clearLocal])

  useEffect(
    () =>
      subscribeOnline((online) => {
        if (!online || useAuthStore.getState().status !== 'authenticated') return
        if (syncedUserId.current !== useAuthStore.getState().user?.id) return
        void syncNow()
      }),
    [syncNow],
  )

  return <>{children}</>
}
