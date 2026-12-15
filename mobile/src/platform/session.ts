import {
  createSession,
  parseSession,
  sessionStatus,
  touchSession,
  type Session,
  type SessionPolicy,
  type SessionStatus,
} from '@/domain/session'
import { SECURITY } from './config'
import { SECRET_KEYS, secureStore, type SecretStore } from './secureStorage'

export const DEFAULT_POLICY: SessionPolicy = {
  idleTimeoutMs: SECURITY.SESSION_IDLE_TIMEOUT_MS,
  maxAgeMs: SECURITY.SESSION_MAX_AGE_MS,
}

/** Session record persisted in SecureStore (outside the SQLite blob). */
export class SessionManager {
  private cache: Session | null = null
  private lastWrite = 0

  constructor(
    private readonly secrets: SecretStore = secureStore,
    private readonly policy: SessionPolicy = DEFAULT_POLICY,
    private readonly touchIntervalMs: number = SECURITY.SESSION_TOUCH_INTERVAL_MS,
  ) {}

  async load(): Promise<Session | null> {
    this.cache = parseSession(await this.secrets.get(SECRET_KEYS.session).catch(() => null))
    return this.cache
  }

  /** Loads the stored session and reports whether it may still be used. Invalid sessions are deleted. */
  async resume(now: number): Promise<{ session: Session | null; status: SessionStatus | 'none' }> {
    const session = await this.load()
    if (!session) return { session: null, status: 'none' }
    const status = sessionStatus(session, now, this.policy)
    if (status !== 'valid') {
      await this.clear()
      return { session: null, status }
    }
    return { session, status }
  }

  async start(userId: string, now: number): Promise<Session> {
    const session = createSession(userId, now)
    await this.write(session, now)
    return session
  }

  /** Foreground activity heartbeat; throttled so we don't hit the keychain on every action. */
  async touch(now: number, { force = false } = {}): Promise<void> {
    if (!this.cache) return
    if (!force && now - this.lastWrite < this.touchIntervalMs) return
    await this.write(touchSession(this.cache, now), now)
  }

  /** Checks the in-memory session against the idle/max-age policy (used when returning from background). */
  check(now: number): SessionStatus | 'none' {
    return this.cache ? sessionStatus(this.cache, now, this.policy) : 'none'
  }

  get current(): Session | null {
    return this.cache
  }

  async clear(): Promise<void> {
    this.cache = null
    this.lastWrite = 0
    await this.secrets.remove(SECRET_KEYS.session).catch(() => undefined)
  }

  private async write(session: Session, now: number): Promise<void> {
    this.cache = session
    this.lastWrite = now
    await this.secrets.set(SECRET_KEYS.session, JSON.stringify(session)).catch(() => undefined)
  }
}
