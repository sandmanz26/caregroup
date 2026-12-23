import { syncOutboxEntrySchema, syncPullResultSchema, syncPushRequestSchema, syncPushResultSchema } from '../dto/sync'

describe('sync DTOs', () => {
  it('validates outbox push entries and acks', () => {
    const entry = syncOutboxEntrySchema.parse({
      id: 'ob123',
      action: 'checkInPelayanan',
      args: [{ roleName: 'Usher', date: '2026-08-13' }],
      at: Date.now(),
    })
    expect(syncPushRequestSchema.parse({ entries: [entry] }).entries).toHaveLength(1)
    expect(
      syncPushResultSchema.parse({
        acks: [
          { id: 'ob123', ok: true },
          { id: 'ob456', ok: false, retryable: false, code: 'FORBIDDEN', error: 'Tidak boleh' },
        ],
        cursor: '12',
      }).acks[1]?.retryable,
    ).toBe(false)
  })

  it('validates pull snapshot result', () => {
    const parsed = syncPullResultSchema.parse({
      cursor: '13',
      changes: [{ type: 'snapshot', data: { any: 'payload' } }],
    })
    expect(parsed.changes[0]?.type).toBe('snapshot')
    expect(syncPullResultSchema.safeParse({ cursor: '13', changes: [{ type: 'other', data: {} }] }).success).toBe(false)
  })
})
