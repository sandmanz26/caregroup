// Session record + timeout rules — pure. The record itself is kept in SecureStore (platform/session.ts),
// never inside the SQLite state blob.

export interface Session {
  userId: string
  createdAt: number
  lastActiveAt: number
}

export interface SessionPolicy {
  idleTimeoutMs: number
  maxAgeMs: number
}

export type SessionStatus = 'valid' | 'idle' | 'expired'

export function createSession(userId: string, now: number): Session {
  return { userId, createdAt: now, lastActiveAt: now }
}

export function touchSession(session: Session, now: number): Session {
  return now > session.lastActiveAt ? { ...session, lastActiveAt: now } : session
}

/**
 * 'idle'    — no activity for longer than the idle timeout (e.g. 30 min in the background);
 * 'expired' — older than the absolute maximum age;
 * A clock moved backwards (now < lastActiveAt / createdAt) is treated as expired, not as a free pass.
 */
export function sessionStatus(session: Session, now: number, policy: SessionPolicy): SessionStatus {
  if (now < session.createdAt || now < session.lastActiveAt) return 'expired'
  if (now - session.createdAt > policy.maxAgeMs) return 'expired'
  if (now - session.lastActiveAt > policy.idleTimeoutMs) return 'idle'
  return 'valid'
}

export function parseSession(raw: string | null): Session | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Partial<Session>
    if (typeof v.userId !== 'string' || !v.userId) return null
    if (typeof v.createdAt !== 'number' || typeof v.lastActiveAt !== 'number') return null
    if (!Number.isFinite(v.createdAt) || !Number.isFinite(v.lastActiveAt)) return null
    return { userId: v.userId, createdAt: v.createdAt, lastActiveAt: v.lastActiveAt }
  } catch {
    return null
  }
}
