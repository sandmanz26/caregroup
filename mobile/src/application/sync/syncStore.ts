import { create } from 'zustand'

export type SyncStatus = 'idle' | 'syncing' | 'error' | 'offline'

interface SyncState {
  status: SyncStatus
  lastSyncedAt: number | null
  cursor: string | null
  pendingCount: number
  storageMode: 'encrypted' | 'memory' | null
  setStorageMode: (mode: 'encrypted' | 'memory') => void
  setPendingCount: (count: number) => void
  setStatus: (status: SyncStatus) => void
  setSynced: (cursor: string | null, at: number) => void
  reset: () => void
}

export const useSyncStore = create<SyncState>((set) => ({
  status: 'idle',
  lastSyncedAt: null,
  cursor: null,
  pendingCount: 0,
  storageMode: null,
  setStorageMode: (storageMode) => set({ storageMode }),
  setPendingCount: (pendingCount) => set({ pendingCount }),
  setStatus: (status) => set({ status }),
  setSynced: (cursor, at) => set({ status: 'idle', cursor, lastSyncedAt: at }),
  reset: () => set({ status: 'idle', lastSyncedAt: null, cursor: null, pendingCount: 0 }),
}))
