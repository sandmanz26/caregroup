// Offline-first sync abstraction.
//
// Every mutating store action appends an entry to a persisted OUTBOX (action name, args with
// secrets removed, timestamp, id). Nothing talks to a server yet: `LocalOnlySyncService` simply
// acknowledges entries. When the backend arrives, implement `SyncService` against the API and swap
// it in `createSyncService()`; the outbox, the flush-when-online logic and the Pengaturan counter
// stay as they are.
//
// CONTRACT for the future API (see SECURITY.md for the server-side requirements):
//   push(entries) -> acks
//     - entries are delivered oldest-first and each carries a client-generated, globally unique
//       `id`; the server MUST treat `id` as an idempotency key (a retried push must not double-apply).
//     - the server answers one SyncAck per entry: { id, ok: true } to accept, or
//       { id, ok: false, retryable } to reject. Retryable failures stay in the outbox; permanent ones
//       are dropped by the client after being surfaced (conflict handling is server-authoritative).
//     - throwing (network/5xx) means "nothing was acknowledged"; the client retries later.
//   pull(since) -> { cursor, changes }
//     - `since` is the opaque cursor from the previous pull (null = first sync); the server returns
//       changes after that point and a new cursor. Applying pulled changes to local state is the job
//       of the store (not wired yet).

export interface OutboxEntry {
  id: string
  /** Store action name, e.g. 'addPrayer'. */
  action: string
  /** JSON-safe arguments with secrets removed (see redactArgs). */
  args: unknown[]
  /** Epoch ms when the user performed it. */
  at: number
}

export interface SyncAck {
  id: string
  ok: boolean
  /** Only meaningful when ok is false: keep the entry and retry later. */
  retryable?: boolean
}

export interface PullResult {
  cursor: string | null
  changes: unknown[]
}

export interface SyncService {
  push(entries: OutboxEntry[]): Promise<SyncAck[]>
  pull(since: string | null): Promise<PullResult>
}

/** No backend yet: accepts everything so the outbox drains (data remains on the device only). */
export class LocalOnlySyncService implements SyncService {
  async push(entries: OutboxEntry[]): Promise<SyncAck[]> {
    return entries.map((e) => ({ id: e.id, ok: true }))
  }
  async pull(since: string | null): Promise<PullResult> {
    return { cursor: since, changes: [] }
  }
}

export function createSyncService(): SyncService {
  return new LocalOnlySyncService()
}

/** Actions that never enter the outbox: session/UI-only or credential operations the server owns. */
export const LOCAL_ONLY_ACTIONS: ReadonlySet<string> = new Set([
  'signIn',
  'logout',
  'setFontScale',
  'changePassword',
  'setCredential',
])

/** Args that must never be persisted in the outbox for a given action (by index). Currently none carry secrets. */
const SECRET_ARG_INDEXES: Record<string, number[]> = {}

export function redactArgs(action: string, args: readonly unknown[]): unknown[] {
  const secret = SECRET_ARG_INDEXES[action] ?? []
  return args.map((a, i) => (secret.includes(i) ? '[redacted]' : a))
}

export function makeOutboxEntry(action: string, args: readonly unknown[], at: number, nonce: string): OutboxEntry {
  return { id: `ob${at.toString(36)}${nonce}`, action, args: redactArgs(action, args), at }
}

/** Appends and enforces the size bound (drops the oldest entries first). */
export function appendOutbox(outbox: readonly OutboxEntry[], entry: OutboxEntry, max: number): OutboxEntry[] {
  const next = [...outbox, entry]
  return next.length > max ? next.slice(next.length - max) : next
}

export interface FlushResult {
  remaining: OutboxEntry[]
  acked: number
  /** True when the service threw: nothing was acknowledged. */
  failed: boolean
}

/**
 * Pushes the outbox and removes acknowledged entries. An entry stays when the service didn't ack it
 * or acked `{ ok:false, retryable:true }`; an `{ ok:false, retryable:false }` is dropped (permanent
 * rejection). Entries appended while the push was in flight are preserved by the caller (it passes a
 * snapshot and merges `remaining` with anything newer).
 */
export async function flushOutbox(snapshot: readonly OutboxEntry[], service: SyncService): Promise<FlushResult> {
  if (snapshot.length === 0) return { remaining: [], acked: 0, failed: false }
  let acks: SyncAck[]
  try {
    acks = await service.push([...snapshot])
  } catch {
    return { remaining: [...snapshot], acked: 0, failed: true }
  }
  const done = new Set(acks.filter((a) => a.ok || a.retryable === false).map((a) => a.id))
  const remaining = snapshot.filter((e) => !done.has(e.id))
  return { remaining, acked: snapshot.length - remaining.length, failed: false }
}

export function parseOutbox(raw: string | null): OutboxEntry[] {
  if (!raw) return []
  try {
    const v: unknown = JSON.parse(raw)
    if (!Array.isArray(v)) return []
    return v.filter(
      (e): e is OutboxEntry =>
        typeof e === 'object' && e !== null && typeof (e as OutboxEntry).id === 'string' &&
        typeof (e as OutboxEntry).action === 'string' && Array.isArray((e as OutboxEntry).args) &&
        typeof (e as OutboxEntry).at === 'number',
    )
  } catch {
    return []
  }
}
