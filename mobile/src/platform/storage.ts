// Encrypted at-rest storage: expo-sqlite built with SQLCipher (config plugin option
// `useSQLCipher: true`), a random 256-bit key generated with expo-crypto and kept in SecureStore
// (WHEN_UNLOCKED_THIS_DEVICE_ONLY). A simple key/value table holds JSON documents.
//
// Failure policy: if encrypted storage cannot be opened (web, SecureStore unavailable, SQLCipher
// error) the app falls back to a MEMORY-ONLY store — personal data is never written in plaintext.
import { Platform } from 'react-native'
import { log } from './log'
import { randomHex } from './random'
import { SECRET_KEYS, secureStore, type SecretStore } from './secureStorage'

export interface KeyValueStore {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  remove(key: string): Promise<void>
  /** Closes the underlying handle (best effort). */
  close(): Promise<void>
}

export type StorageMode = 'encrypted' | 'memory'

export interface OpenedStorage {
  store: KeyValueStore
  mode: StorageMode
  /** True when the database file was created in this call (first run, reinstall, or key loss). */
  fresh: boolean
}

export const DB_NAME = 'shema.db'

/** The slice of expo-sqlite we use, so tests can supply a fake. */
export interface SqliteDb {
  execAsync(sql: string): Promise<void>
  runAsync(sql: string, ...params: unknown[]): Promise<unknown>
  getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null>
  closeAsync(): Promise<void>
}
export interface SqliteModule {
  openDatabaseAsync(name: string): Promise<SqliteDb>
  deleteDatabaseAsync(name: string): Promise<void>
}

export function createMemoryStore(): KeyValueStore {
  const map = new Map<string, string>()
  return {
    get: async (k) => map.get(k) ?? null,
    set: async (k, v) => void map.set(k, v),
    remove: async (k) => void map.delete(k),
    close: async () => undefined,
  }
}

/** SQLCipher raw-key syntax: PRAGMA key = "x'<64 hex>'" — must be the first statement on the connection. */
export function pragmaKeySql(hexKey: string): string {
  if (!/^[0-9a-f]{64}$/.test(hexKey)) throw new Error('invalid database key')
  return `PRAGMA key = "x'${hexKey}'";`
}

async function openKeyed(sqlite: SqliteModule, hexKey: string): Promise<SqliteDb> {
  const db = await sqlite.openDatabaseAsync(DB_NAME)
  try {
    await db.execAsync(pragmaKeySql(hexKey)) // before ANY other query
    // Touching the schema fails with "file is not a database" when the key is wrong.
    await db.getFirstAsync('SELECT count(*) AS n FROM sqlite_master')
    await db.execAsync('CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);')
    return db
  } catch (e) {
    await db.closeAsync().catch(() => undefined)
    throw e
  }
}

function wrap(db: SqliteDb): KeyValueStore {
  return {
    async get(key) {
      const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key)
      return row ? row.value : null
    },
    async set(key, value) {
      await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, value)
    },
    async remove(key) {
      await db.runAsync('DELETE FROM kv WHERE key = ?', key)
    },
    close: () => db.closeAsync(),
  }
}

export async function openEncryptedStorage(
  sqlite: SqliteModule,
  secrets: SecretStore = secureStore,
): Promise<OpenedStorage> {
  let hexKey = await secrets.get(SECRET_KEYS.dbKey)
  let fresh = false
  if (!hexKey) {
    // No key: either first run, or the key was lost (e.g. keychain wiped). Any existing file is
    // unreadable without it, so remove it and start clean rather than failing forever.
    await sqlite.deleteDatabaseAsync(DB_NAME).catch(() => undefined)
    hexKey = randomHex(32)
    await secrets.set(SECRET_KEYS.dbKey, hexKey)
    fresh = true
  }
  try {
    return { store: wrap(await openKeyed(sqlite, hexKey)), mode: 'encrypted', fresh }
  } catch (first) {
    if (fresh) throw first
    // Key present but the file can't be decrypted (corruption / restored from a foreign backup).
    log.warn('encrypted database unreadable, recreating', first)
    await sqlite.deleteDatabaseAsync(DB_NAME).catch(() => undefined)
    hexKey = randomHex(32)
    await secrets.set(SECRET_KEYS.dbKey, hexKey)
    return { store: wrap(await openKeyed(sqlite, hexKey)), mode: 'encrypted', fresh: true }
  }
}

/** Opens encrypted storage on device; memory-only when that is impossible. Never plaintext. */
export async function openStorage(): Promise<OpenedStorage> {
  if (Platform.OS === 'web') return { store: createMemoryStore(), mode: 'memory', fresh: true }
  try {
    const sqlite = (await import('expo-sqlite')) as unknown as SqliteModule
    return await openEncryptedStorage(sqlite)
  } catch (e) {
    log.error('encrypted storage unavailable, using memory only', e)
    return { store: createMemoryStore(), mode: 'memory', fresh: true }
  }
}

// ---------------------------------------------------------------------------
// One-time migration from the old plaintext AsyncStorage payload
// ---------------------------------------------------------------------------

export const LEGACY_ASYNC_KEY = 'shema:v1'

export interface LegacyStore {
  getItem(key: string): Promise<string | null>
  removeItem(key: string): Promise<void>
}

export const KV_KEYS = { state: 'state.v2', outbox: 'outbox.v1' } as const

/**
 * Moves a legacy AsyncStorage payload into the encrypted store, then deletes the plaintext copy.
 * `convert` turns the legacy JSON into the current serialized form (e.g. hashing old plaintext
 * passwords). The legacy key is removed only after the encrypted copy has been written and read back.
 * Returns true when something was migrated.
 */
export async function migrateLegacyAsyncStorage(
  store: KeyValueStore,
  legacy: LegacyStore,
  convert: (legacyJson: string) => Promise<string | null>,
): Promise<boolean> {
  let raw: string | null = null
  try {
    raw = await legacy.getItem(LEGACY_ASYNC_KEY)
  } catch {
    return false
  }
  if (raw === null) return false
  if ((await store.get(KV_KEYS.state)) === null) {
    const converted = await convert(raw)
    if (converted !== null) {
      await store.set(KV_KEYS.state, converted)
      if ((await store.get(KV_KEYS.state)) !== converted) return false // keep legacy until verified
    }
  }
  // Delete the plaintext copy even when it was unreadable/corrupt: it must not linger on disk.
  await legacy.removeItem(LEGACY_ASYNC_KEY)
  return true
}

/** Used on web/dev where there is nothing to migrate. */
export const noLegacy: LegacyStore = { getItem: async () => null, removeItem: async () => undefined }
