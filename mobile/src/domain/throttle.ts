// Login attempt throttling — pure state transitions. Persistence (SecureStore) is in platform/auth.ts.

export interface ThrottleState {
  /** Consecutive failures since the last success / lockout. */
  failures: number
  /** Epoch ms until which login attempts are refused (0 = not locked). */
  lockedUntil: number
}

export interface ThrottleConfig {
  maxFailures: number
  lockoutMs: number
}

export const EMPTY_THROTTLE: ThrottleState = { failures: 0, lockedUntil: 0 }

/** Milliseconds left on the lockout (0 when attempts are allowed). Tolerates a clock moved backwards. */
export function lockRemainingMs(state: ThrottleState, now: number, cfg: ThrottleConfig): number {
  if (state.lockedUntil <= now) return 0
  return Math.min(state.lockedUntil - now, cfg.lockoutMs)
}

export function recordFailure(state: ThrottleState, now: number, cfg: ThrottleConfig): ThrottleState {
  const failures = state.failures + 1
  if (failures >= cfg.maxFailures) return { failures: 0, lockedUntil: now + cfg.lockoutMs }
  return { failures, lockedUntil: 0 }
}

export function recordSuccess(): ThrottleState {
  return EMPTY_THROTTLE
}

/** Defensive parse of a persisted value. */
export function parseThrottle(raw: string | null): ThrottleState {
  if (!raw) return EMPTY_THROTTLE
  try {
    const v = JSON.parse(raw) as Partial<ThrottleState>
    const failures = typeof v.failures === 'number' && Number.isFinite(v.failures) && v.failures >= 0 ? Math.floor(v.failures) : 0
    const lockedUntil = typeof v.lockedUntil === 'number' && Number.isFinite(v.lockedUntil) && v.lockedUntil > 0 ? v.lockedUntil : 0
    return { failures, lockedUntil }
  } catch {
    return EMPTY_THROTTLE
  }
}

export function lockoutMessage(remainingMs: number): string {
  const seconds = Math.max(1, Math.ceil(remainingMs / 1000))
  return `Terlalu banyak percobaan. Coba lagi dalam ${seconds} detik.`
}
