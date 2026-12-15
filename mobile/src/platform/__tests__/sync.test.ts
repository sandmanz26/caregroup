import { isOnlineState } from '../network'
import {
  LOCAL_ONLY_ACTIONS,
  LocalOnlySyncService,
  appendOutbox,
  flushOutbox,
  makeOutboxEntry,
  parseOutbox,
  type OutboxEntry,
  type SyncService,
} from '../sync'

const entry = (n: number): OutboxEntry => makeOutboxEntry('addPrayer', [{ text: `p${n}` }], n, 'x')

describe('outbox', () => {
  it('append keeps order, unique ids and a size bound (oldest dropped)', () => {
    let box: OutboxEntry[] = []
    for (let i = 1; i <= 5; i++) box = appendOutbox(box, entry(i), 3)
    expect(box.map((e) => e.at)).toEqual([3, 4, 5])
    expect(new Set(box.map((e) => e.id)).size).toBe(3)
    expect(box[0]).toMatchObject({ action: 'addPrayer', args: [{ text: 'p3' }], at: 3 })
  })

  it('credential / session commands never enter the outbox', () => {
    for (const a of ['signIn', 'logout', 'changePassword', 'setCredential', 'setFontScale']) expect(LOCAL_ONLY_ACTIONS.has(a)).toBe(true)
    expect(LOCAL_ONLY_ACTIONS.has('addPrayer')).toBe(false)
  })

  it('LocalOnlySyncService acks everything, so flushing drains the outbox', async () => {
    const box = [entry(1), entry(2)]
    const r = await flushOutbox(box, new LocalOnlySyncService())
    expect(r).toEqual({ remaining: [], acked: 2, failed: false })
  })

  it('keeps unacked / retryable entries, drops permanently rejected ones', async () => {
    const box = [entry(1), entry(2), entry(3)]
    const service: SyncService = {
      push: async (es) => [
        { id: es[0]!.id, ok: true },
        { id: es[1]!.id, ok: false, retryable: true },
        { id: es[2]!.id, ok: false, retryable: false },
      ],
      pull: async () => ({ cursor: null, changes: [] }),
    }
    const r = await flushOutbox(box, service)
    expect(r.remaining.map((e) => e.id)).toEqual([box[1]!.id])
    expect(r.acked).toBe(2)
  })

  it('a throwing service leaves the outbox untouched', async () => {
    const box = [entry(1)]
    const service: SyncService = { push: async () => { throw new Error('offline') }, pull: async () => ({ cursor: null, changes: [] }) }
    expect(await flushOutbox(box, service)).toEqual({ remaining: box, acked: 0, failed: true })
  })

  it('an empty outbox does not call the service', async () => {
    const push = jest.fn()
    await flushOutbox([], { push, pull: jest.fn() })
    expect(push).not.toHaveBeenCalled()
  })

  it('parses persisted outbox defensively', () => {
    expect(parseOutbox(null)).toEqual([])
    expect(parseOutbox('{}')).toEqual([])
    expect(parseOutbox(JSON.stringify([entry(1), { id: 1 }]))).toEqual([entry(1)])
  })
})

describe('connectivity', () => {
  it('only a positive offline signal counts as offline', () => {
    expect(isOnlineState({ isConnected: true, isInternetReachable: true })).toBe(true)
    expect(isOnlineState({ isConnected: undefined, isInternetReachable: undefined })).toBe(true)
    expect(isOnlineState(undefined)).toBe(true)
    expect(isOnlineState({ isConnected: false, isInternetReachable: false })).toBe(false)
    expect(isOnlineState({ isConnected: true, isInternetReachable: false })).toBe(false)
  })
})
