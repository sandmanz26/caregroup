import type { SyncOutboxEntry } from '@/domain/entities/sync'
import { getEncryptedStore } from '@/infrastructure/storage/encryptedKv'

export interface StoredSyncState {
  userId: string
  cursor: string | null
  snapshot: unknown | null
  savedAt: number
}

const STATE_KEY = 'sync.state.v1'
const OUTBOX_KEY = 'sync.outbox.v1'

export const syncStorage = {
  async load(userId: string): Promise<StoredSyncState | null> {
    const { store } = await getEncryptedStore()
    const raw = await store.get(STATE_KEY)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw) as Partial<StoredSyncState>
      if (parsed.userId !== userId) return null
      return {
        userId: parsed.userId,
        cursor: typeof parsed.cursor === 'string' ? parsed.cursor : null,
        snapshot: parsed.snapshot ?? null,
        savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0,
      }
    } catch {
      return null
    }
  },

  async save(state: StoredSyncState): Promise<void> {
    const { store } = await getEncryptedStore()
    await store.set(STATE_KEY, JSON.stringify(state))
  },

  async clear(): Promise<void> {
    const { store } = await getEncryptedStore()
    await store.remove(STATE_KEY).catch(() => undefined)
    await store.remove(OUTBOX_KEY).catch(() => undefined)
  },

  async loadOutbox(): Promise<SyncOutboxEntry[]> {
    const { store } = await getEncryptedStore()
    const raw = await store.get(OUTBOX_KEY)
    if (!raw) return []
    try {
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed.filter(
        (entry): entry is SyncOutboxEntry =>
          typeof entry === 'object' &&
          entry !== null &&
          typeof (entry as SyncOutboxEntry).id === 'string' &&
          typeof (entry as SyncOutboxEntry).action === 'string' &&
          Array.isArray((entry as SyncOutboxEntry).args) &&
          typeof (entry as SyncOutboxEntry).at === 'number',
      )
    } catch {
      return []
    }
  },

  async saveOutbox(entries: SyncOutboxEntry[]): Promise<void> {
    const { store } = await getEncryptedStore()
    if (entries.length === 0) await store.remove(OUTBOX_KEY)
    else await store.set(OUTBOX_KEY, JSON.stringify(entries))
  },

  async getStorageMode() {
    return (await getEncryptedStore()).mode
  },
}
