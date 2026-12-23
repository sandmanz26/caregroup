import type { SyncAck, SyncOutboxEntry, SyncPullResult } from '../entities/sync'

export interface SyncService {
  push(entries: SyncOutboxEntry[]): Promise<SyncAck[]>
  pull(since: string | null): Promise<SyncPullResult>
}
