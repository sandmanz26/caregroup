import * as SecureStore from 'expo-secure-store'
import type { AuthTokens, AuthenticatedUser } from '@/domain/entities/auth'
import { storedAuthSessionSchema, type StoredAuthSessionDto } from '@/infrastructure/api/dto/auth'
import { AUTH_SESSION_POLICY } from '@/infrastructure/config/authPolicy'

export interface StoredAuthSession {
  user: AuthenticatedUser
  tokens: AuthTokens
  createdAt: number
  lastActiveAt: number
}

const SESSION_KEY = 'shema.auth.session.v2'

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
}

let cache: StoredAuthSession | null = null
let loaded = false
let lastTouchWrite = 0

function parseSession(raw: string | null): StoredAuthSession | null {
  if (!raw) return null
  try {
    const json: unknown = JSON.parse(raw)
    const parsed = storedAuthSessionSchema.safeParse(json)
    if (!parsed.success) return null
    return parsed.data as StoredAuthSession
  } catch {
    return null
  }
}

async function write(session: StoredAuthSession): Promise<void> {
  cache = session
  loaded = true
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session), OPTIONS)
}

export const authSessionStorage = {
  /** Loads the encrypted session once and keeps an in-memory copy for axios interceptors. */
  async load(): Promise<StoredAuthSession | null> {
    if (loaded) return cache
    loaded = true
    try {
      const raw = await SecureStore.getItemAsync(SESSION_KEY, OPTIONS)
      cache = parseSession(raw)
      if (raw && !cache) {
        await SecureStore.deleteItemAsync(SESSION_KEY, OPTIONS).catch(() => undefined)
      }
      return cache
    } catch {
      cache = null
      return null
    }
  },

  async save(user: AuthenticatedUser, tokens: AuthTokens, now = Date.now()): Promise<StoredAuthSession> {
    const existing = await this.load()
    const sameUser = existing?.user.id === user.id
    const session: StoredAuthSession = {
      user,
      tokens,
      createdAt: sameUser ? existing.createdAt : now,
      lastActiveAt: now,
    }
    await write(session)
    lastTouchWrite = now
    return session
  },

  async updateUser(user: AuthenticatedUser): Promise<void> {
    const existing = await this.load()
    if (!existing) return
    await write({ ...existing, user })
  },

  async updateTokens(tokens: AuthTokens, user?: AuthenticatedUser): Promise<void> {
    const existing = await this.load()
    if (!existing) return
    const now = Date.now()
    await write({
      ...existing,
      ...(user ? { user } : {}),
      tokens,
      lastActiveAt: now,
    })
    lastTouchWrite = now
  },

  /** Updates lastActiveAt (throttled unless forced, e.g. when the app goes to background). */
  async touch(now = Date.now(), { force = false }: { force?: boolean } = {}): Promise<void> {
    const existing = await this.load()
    if (!existing) return
    if (!force && now - lastTouchWrite < AUTH_SESSION_POLICY.touchIntervalMs) return
    lastTouchWrite = now
    await write({ ...existing, lastActiveAt: now })
  },

  async clear(): Promise<void> {
    cache = null
    loaded = true
    lastTouchWrite = 0
    await SecureStore.deleteItemAsync(SESSION_KEY, OPTIONS).catch(() => undefined)
  },

  isExpired(session: Pick<StoredAuthSession, 'createdAt' | 'lastActiveAt'>, now = Date.now()): boolean {
    return (
      now - session.lastActiveAt > AUTH_SESSION_POLICY.idleTimeoutMs ||
      now - session.createdAt > AUTH_SESSION_POLICY.maxAgeMs
    )
  },
}

/** Test hook: drops the module cache so tests can simulate a cold start. */
export function resetAuthSessionStorageMemory(): void {
  cache = null
  loaded = false
  lastTouchWrite = 0
}

export type { StoredAuthSessionDto }
