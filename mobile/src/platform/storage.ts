// Encrypted at-rest storage: expo-sqlite built with SQLCipher (config plugin option
// `useSQLCipher: true`), a random 256-bit key generated with expo-crypto and kept in SecureStore
// (WHEN_UNLOCKED_THIS_DEVICE_ONLY). A simple key/value table holds JSON documents (sync snapshot,
// cursor/outbox, UI preferences).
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
  close(): Promise<void>
}

export type StorageMode = 'encrypted' | 'memory'

export interface OpenedStorage {
  store: KeyValueStore
  mode: StorageMode
  fresh: boolean
}

const DB_NAME = 'shema.db'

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
    await db.execAsync(pragmaKeySql(hexKey))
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
    await sqlite.deleteDatabaseAsync(DB_NAME).catch(() => undefined)
    hexKey = randomHex(32)
    await secrets.set(SECRET_KEYS.dbKey, hexKey)
    fresh = true
  }
  try {
    return { store: wrap(await openKeyed(sqlite, hexKey)), mode: 'encrypted', fresh }
  } catch (first) {
    if (fresh) throw first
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
