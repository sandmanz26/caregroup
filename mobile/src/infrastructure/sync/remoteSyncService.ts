import type { SyncAck, SyncOutboxEntry, SyncPullResult } from '@/domain/entities/sync'
import type { SyncService } from '@/domain/repositories/SyncService'
import { apiClient } from '@/infrastructure/api/client'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import {
  syncPushRequestSchema,
  syncPushResultSchema,
  syncPullResultSchema,
} from '@/infrastructure/api/dto/sync'

export const remoteSyncService: SyncService = {
  async push(entries: SyncOutboxEntry[]): Promise<SyncAck[]> {
    const payload = parseApiInput(syncPushRequestSchema, { entries })
    const response = await apiClient.post('/sync/push', payload)
    const data = parseApiResponse(syncPushResultSchema, response.data)
    return data.acks.map((ack) => ({
      id: ack.id,
      ok: ack.ok,
      ...(ack.retryable !== undefined ? { retryable: ack.retryable } : {}),
      ...(ack.code ? { code: ack.code } : {}),
      ...(ack.error ? { error: ack.error } : {}),
    }))
  },

  async pull(since: string | null): Promise<SyncPullResult> {
    const response = await apiClient.get('/sync/pull', { params: since ? { since } : {} })
    const data = parseApiResponse(syncPullResultSchema, response.data)
    return {
      cursor: data.cursor,
      changes: data.changes.map((change) => ({ type: change.type, data: change.data })),
    }
  },
}
