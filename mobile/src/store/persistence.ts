import type { DomainState, PasswordCredential } from '@/domain/types'
import { createInitialState } from './initialState'

/** Legacy plaintext AsyncStorage key (v1 payloads). Only read once by the migration, then deleted. */
export const STORAGE_KEY = 'shema:v1'
/**
 * Bump when the persisted shape changes, and add a step to `migrations`.
 * v2: accounts carry a salted password hash (`credential`) instead of a plaintext `password`;
 *     the signed-in user id is no longer persisted (the session lives in SecureStore).
 * v3: prayers gain optional `careGroupId` and `isAnonymous`.
 */
export const SCHEMA_VERSION = 3

export interface PersistedEnvelope {
  version: number
  savedAt: number
  data: unknown
}

/** `migrations[n]` upgrades persisted data from version n to n + 1. */
export const migrations: Record<number, (data: Record<string, unknown>) => Record<string, unknown>> = {
  // v1 -> v2 needs async hashing, so it runs in `upgradeLegacyCredentials` before these sync steps.
  1: (data) => data,
  // v2 -> v3: prayers get `careGroupId` (unknown for old entries -> null) and `isAnonymous` (old entries
  // were anonymous exactly when posted under the name "Anonim"). Optional fields, so nothing else changes.
  2: (data) => {
    if (!Array.isArray(data.prayers)) return data
    return {
      ...data,
      prayers: data.prayers.map((p: unknown) => {
        if (!isRecord(p)) return p
        return { ...p, careGroupId: p.careGroupId ?? null, isAnonymous: typeof p.isAnonymous === 'boolean' ? p.isAnonymous : p.name === 'Anonim' }
      }),
    }
  },
}

/** Hashes a plaintext password (injected so this module stays free of native imports). */
export type Hasher = (password: string) => Promise<PasswordCredential>

/**
 * v1 -> v2: replaces every plaintext `password` (registered accounts and per-user overrides) with a
 * salted hash, and drops the persisted sign-in. Accounts that somehow have no password are removed
 * from overrides / kept without a credential (they simply cannot log in until an admin resets them).
 */
export async function upgradeLegacyCredentials(data: Record<string, unknown>, hash: Hasher): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = { ...data, authUserId: null }
  if (Array.isArray(data.registeredUsers)) {
    out.registeredUsers = await Promise.all(
      data.registeredUsers.map(async (u: unknown) => {
        if (!isRecord(u)) return u
        const { password, ...rest } = u
        if (typeof password === 'string' && password) return { ...rest, credential: await hash(password) }
        return rest
      }),
    )
  }
  if (isRecord(data.userOverrides)) {
    const overrides: Record<string, unknown> = {}
    for (const [id, o] of Object.entries(data.userOverrides)) {
      if (!isRecord(o)) continue
      const { password, ...rest } = o
      overrides[id] = typeof password === 'string' && password ? { ...rest, credential: await hash(password) } : rest
    }
    out.userOverrides = overrides
  }
  return out
}

export function migrate(data: Record<string, unknown>, fromVersion: number): Record<string, unknown> {
  let current = data
  for (let v = fromVersion; v < SCHEMA_VERSION; v++) {
    const step = migrations[v]
    if (step) current = step(current)
  }
  return current
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/**
 * Merges untrusted persisted data over the seed defaults: a key is only taken when its JSON kind
 * (array / object / string / number / null) matches the default's, so a corrupted or older payload
 * can't crash the app — missing or malformed keys fall back to seed values.
 */
export function sanitize(raw: Record<string, unknown>): DomainState {
  const base = createInitialState()
  const out: Record<string, unknown> = { ...base }
  for (const key of Object.keys(base) as (keyof DomainState)[]) {
    if (!(key in raw)) continue
    const incoming = raw[key]
    const fallback = base[key]
    const sameKind =
      Array.isArray(fallback) ? Array.isArray(incoming)
      : isRecord(fallback) ? isRecord(incoming)
      : fallback === null ? incoming === null || typeof incoming === 'string'
      : typeof incoming === typeof fallback
    if (sameKind) out[key] = incoming
  }
  out.authUserId = null // never restored from the blob; see SECURITY.md (session in SecureStore)
  out.registeredUsers = (Array.isArray(out.registeredUsers) ? out.registeredUsers : []).filter(isStoredAccount)
  return out as unknown as DomainState
}

function isStoredAccount(u: unknown): boolean {
  if (!isRecord(u) || typeof u.id !== 'string' || typeof u.phone !== 'string') return false
  const c = u.credential
  return isRecord(c) && typeof c.salt === 'string' && typeof c.hash === 'string' && typeof c.iterations === 'number'
}

export function serialize(state: DomainState): string {
  // The signed-in user id is deliberately not persisted here (session record is in SecureStore).
  const envelope: PersistedEnvelope = { version: SCHEMA_VERSION, savedAt: Date.now(), data: { ...state, authUserId: null } }
  return JSON.stringify(envelope)
}

/**
 * Parses a persisted payload. Versions 2..current are migrated synchronously; null is returned when
 * absent/corrupt, from a newer app version, or a v1 payload (those need async hashing: see upgradeSerialized).
 */
export function deserialize(json: string | null): DomainState | null {
  if (!json) return null
  try {
    const parsed: unknown = JSON.parse(json)
    if (!isRecord(parsed) || typeof parsed.version !== 'number' || !isRecord(parsed.data)) return null
    if (parsed.version > SCHEMA_VERSION || parsed.version < 2) return null
    return sanitize(migrate(parsed.data, parsed.version))
  } catch {
    return null
  }
}

/**
 * Parses a payload of ANY supported version (v1 legacy plaintext-password payloads are upgraded,
 * which needs async hashing) and returns it serialized in the current format, or null if unusable.
 */
export async function upgradeSerialized(json: string, hash: Hasher): Promise<string | null> {
  try {
    const parsed: unknown = JSON.parse(json)
    if (!isRecord(parsed) || typeof parsed.version !== 'number' || !isRecord(parsed.data)) return null
    if (parsed.version > SCHEMA_VERSION || parsed.version < 1) return null
    let data = parsed.data
    if (parsed.version < 2) data = await upgradeLegacyCredentials(data, hash)
    return serialize(sanitize(migrate(data, Math.max(parsed.version, 2))))
  } catch {
    return null
  }
}
