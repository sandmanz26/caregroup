/* eslint-disable import/first */
const mockSecureStore = new Map<string, string>()
const mockSetOptions: unknown[] = []
jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
  getItemAsync: async (k: string) => mockSecureStore.get(k) ?? null,
  setItemAsync: async (k: string, v: string, o: unknown) => {
    mockSetOptions.push(o)
    mockSecureStore.set(k, v)
  },
  deleteItemAsync: async (k: string) => void mockSecureStore.delete(k),
}))

import { createInitialState } from '@/store/initialState'
import { SCHEMA_VERSION, STORAGE_KEY, deserialize, upgradeSerialized } from '@/store/persistence'
import { hashPassword, verifyPassword } from '../credentials'
import { SECRET_KEYS, secureStore } from '../secureStorage'
import {
  KV_KEYS,
  LEGACY_ASYNC_KEY,
  createMemoryStore,
  migrateLegacyAsyncStorage,
  openEncryptedStorage,
  pragmaKeySql,
  type SqliteDb,
  type SqliteModule,
} from '../storage'
import { memorySecrets } from './helpers'

function fakeSqlite(opts: { files?: Set<string>; failKey?: string } = {}) {
  const log: string[] = []
  const files = opts.files ?? new Set<string>()
  const tables = new Map<string, Map<string, string>>()
  const mod: SqliteModule = {
    async openDatabaseAsync(name) {
      files.add(name)
      const rows = tables.get(name) ?? new Map<string, string>()
      tables.set(name, rows)
      let keyed = ''
      const db: SqliteDb = {
        async execAsync(sql) {
          log.push(sql)
          const m = /PRAGMA key = "x'([0-9a-f]+)'"/.exec(sql)
          if (m) keyed = m[1]!
        },
        async getFirstAsync(sql: string, ...params: unknown[]) {
          log.push(sql)
          if (!keyed) throw new Error('file is not a database')
          if (opts.failKey && keyed === opts.failKey) throw new Error('file is not a database')
          if (sql.startsWith('SELECT value')) {
            const v = rows.get(params[0] as string)
            return (v === undefined ? null : { value: v }) as never
          }
          return { n: 0 } as never
        },
        async runAsync(sql: string, ...params: unknown[]) {
          log.push(sql)
          if (sql.startsWith('INSERT')) rows.set(params[0] as string, params[1] as string)
          if (sql.startsWith('DELETE')) rows.delete(params[0] as string)
        },
        async closeAsync() {},
      }
      return db
    },
    async deleteDatabaseAsync(name) {
      files.delete(name)
      tables.delete(name)
    },
  }
  return { mod, log, files }
}

describe('encrypted storage', () => {
  it('generates a 256-bit key, stores it, and sends PRAGMA key before any other statement', async () => {
    const secrets = memorySecrets()
    const { mod, log } = fakeSqlite()
    const opened = await openEncryptedStorage(mod, secrets)
    const key = secrets.data.get(SECRET_KEYS.dbKey)!
    expect(key).toMatch(/^[0-9a-f]{64}$/)
    expect(opened).toMatchObject({ mode: 'encrypted', fresh: true })
    expect(log[0]).toBe(`PRAGMA key = "x'${key}'";`)

    await opened.store.set('k', 'v')
    expect(await opened.store.get('k')).toBe('v')
    await opened.store.remove('k')
    expect(await opened.store.get('k')).toBeNull()
  })

  it('reuses the existing key on the next launch', async () => {
    const secrets = memorySecrets()
    const sqlite = fakeSqlite()
    await openEncryptedStorage(sqlite.mod, secrets)
    const key = secrets.data.get(SECRET_KEYS.dbKey)
    const again = await openEncryptedStorage(sqlite.mod, secrets)
    expect(secrets.data.get(SECRET_KEYS.dbKey)).toBe(key)
    expect(again.fresh).toBe(false)
  })

  it('recreates the database when the key was lost (file unreadable without it)', async () => {
    const secrets = memorySecrets()
    const sqlite = fakeSqlite({ files: new Set(['shema.db']) })
    const deleteSpy = jest.spyOn(sqlite.mod, 'deleteDatabaseAsync')
    const opened = await openEncryptedStorage(sqlite.mod, secrets)
    expect(deleteSpy).toHaveBeenCalledWith('shema.db')
    expect(opened.fresh).toBe(true)
  })

  it('recreates the database with a new key when decryption fails', async () => {
    const secrets = memorySecrets()
    const badKey = 'a'.repeat(64)
    secrets.data.set(SECRET_KEYS.dbKey, badKey)
    const sqlite = fakeSqlite({ failKey: badKey })
    const opened = await openEncryptedStorage(sqlite.mod, secrets)
    expect(opened.fresh).toBe(true)
    expect(secrets.data.get(SECRET_KEYS.dbKey)).not.toBe(badKey)
  })

  it('rejects malformed keys in the PRAGMA (no SQL injection through the key)', () => {
    expect(() => pragmaKeySql('abc')).toThrow()
    expect(() => pragmaKeySql(`${'a'.repeat(63)}'`)).toThrow()
    expect(pragmaKeySql('0'.repeat(64))).toBe(`PRAGMA key = "x'${'0'.repeat(64)}'";`)
  })

  it('keeps secrets WHEN_UNLOCKED_THIS_DEVICE_ONLY', async () => {
    mockSetOptions.length = 0
    await secureStore.set('k', 'v')
    expect(mockSetOptions[0]).toEqual({ keychainAccessible: 6 })
  })
})

describe('AsyncStorage -> encrypted migration', () => {
  const legacyV1 = async () => {
    const base = createInitialState()
    return JSON.stringify({
      version: 1,
      savedAt: 1,
      data: {
        ...base,
        authUserId: 'u_jemaat',
        fontScale: 1.3,
        registeredUsers: [
          { id: 'u1', name: 'Rina', initials: 'R', phone: '081270001122', password: 'Plain-pass-9', role: 'jemaat', journeyStageId: 'newcomer', careGroupId: 'cg1', memberId: null },
        ],
        userOverrides: { u_jemaat: { name: 'Calvin X', password: 'Changed-pass-7' } },
      },
    })
  }

  function legacyStore(initial: string | null) {
    const data = new Map<string, string>()
    if (initial !== null) data.set(LEGACY_ASYNC_KEY, initial)
    return { data, getItem: async (k: string) => data.get(k) ?? null, removeItem: async (k: string) => void data.delete(k) }
  }

  it('moves the payload, hashes legacy plaintext passwords, drops the sign-in and deletes the AsyncStorage copy', async () => {
    const store = createMemoryStore()
    const legacy = legacyStore(await legacyV1())
    expect(STORAGE_KEY).toBe(LEGACY_ASYNC_KEY)

    const migrated = await migrateLegacyAsyncStorage(store, legacy, (json) => upgradeSerialized(json, hashPassword))
    expect(migrated).toBe(true)
    expect(legacy.data.has(LEGACY_ASYNC_KEY)).toBe(false)

    const raw = (await store.get(KV_KEYS.state))!
    expect(raw).not.toContain('Plain-pass-9')
    expect(raw).not.toContain('Changed-pass-7')
    expect(raw).not.toContain('"password"')
    const state = deserialize(raw)!
    expect(JSON.parse(raw).version).toBe(SCHEMA_VERSION)
    expect(state.authUserId).toBeNull()
    expect(state.fontScale).toBe(1.3)
    expect(state.userOverrides.u_jemaat?.name).toBe('Calvin X')
    expect(await verifyPassword('Plain-pass-9', state.registeredUsers[0]!.credential)).toBe(true)
    expect(await verifyPassword('Changed-pass-7', state.userOverrides.u_jemaat!.credential!)).toBe(true)
  })

  it('does nothing when there is no legacy payload', async () => {
    const store = createMemoryStore()
    expect(await migrateLegacyAsyncStorage(store, legacyStore(null), async (j) => j)).toBe(false)
    expect(await store.get(KV_KEYS.state)).toBeNull()
  })

  it('never overwrites existing encrypted data, but still removes the stale plaintext copy', async () => {
    const store = createMemoryStore()
    await store.set(KV_KEYS.state, 'existing')
    const legacy = legacyStore(await legacyV1())
    expect(await migrateLegacyAsyncStorage(store, legacy, async (j) => j)).toBe(true)
    expect(await store.get(KV_KEYS.state)).toBe('existing')
    expect(legacy.data.size).toBe(0)
  })

  it('deletes an unreadable legacy payload instead of leaving it on disk', async () => {
    const store = createMemoryStore()
    const legacy = legacyStore('{corrupt')
    await migrateLegacyAsyncStorage(store, legacy, (json) => upgradeSerialized(json, hashPassword))
    expect(await store.get(KV_KEYS.state)).toBeNull()
    expect(legacy.data.size).toBe(0)
  })

  it('keeps the legacy copy if the encrypted write cannot be verified', async () => {
    const store = createMemoryStore()
    store.set = async () => undefined // write silently lost
    const legacy = legacyStore(await legacyV1())
    expect(await migrateLegacyAsyncStorage(store, legacy, (json) => upgradeSerialized(json, hashPassword))).toBe(false)
    expect(legacy.data.has(LEGACY_ASYNC_KEY)).toBe(true)
  })
})
