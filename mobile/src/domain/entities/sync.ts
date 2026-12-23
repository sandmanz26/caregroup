export interface SyncOutboxEntry {
  id: string
  action: string
  args: unknown[]
  at: number
}

export interface SyncAck {
  id: string
  ok: boolean
  retryable?: boolean
  code?: string
  error?: string
}

export type SyncChange = { type: 'snapshot'; data: unknown }

export interface SyncPullResult {
  cursor: string | null
  changes: SyncChange[]
}
