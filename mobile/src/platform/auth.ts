import { EMPTY_THROTTLE, lockRemainingMs, lockoutMessage, parseThrottle, recordFailure, recordSuccess, type ThrottleConfig, type ThrottleState } from '@/domain/throttle'
import { selectStoredUsers } from '@/domain/logic/selectors'
import { demoStoredUsers } from '@/domain/data/seed'
import { normalizePhone } from '@/domain/validation'
import type { DomainState, PasswordCredential, StoredAccount } from '@/domain/types'
import { DEMO_MODE, SECURITY } from './config'
import { dummyVerify, verifyPassword } from './credentials'
import { SECRET_KEYS, secureStore, type SecretStore } from './secureStorage'

/** One message for "no such number" and "wrong password" — never reveals which. */
export const LOGIN_ERROR = 'Nomor WA atau kata sandi salah.'

export type LoginOutcome =
  | { ok: true; userId: string }
  | { ok: false; error: string; /** Seconds until the next attempt is allowed (lockout only). */ retryAfterSec?: number }

export interface AuthDeps {
  secrets?: SecretStore
  now?: () => number
  throttle?: ThrottleConfig
  demoMode?: boolean
  verify?: (password: string, credential: PasswordCredential) => Promise<boolean>
  dummy?: (password: string) => Promise<void>
}

const DEFAULT_THROTTLE: ThrottleConfig = { maxFailures: SECURITY.LOGIN_MAX_FAILURES, lockoutMs: SECURITY.LOGIN_LOCKOUT_MS }

async function loadThrottle(secrets: SecretStore): Promise<ThrottleState> {
  try {
    return parseThrottle(await secrets.get(SECRET_KEYS.throttle))
  } catch {
    return EMPTY_THROTTLE
  }
}

async function saveThrottle(secrets: SecretStore, state: ThrottleState): Promise<void> {
  try {
    if (state.failures === 0 && state.lockedUntil === 0) await secrets.remove(SECRET_KEYS.throttle)
    else await secrets.set(SECRET_KEYS.throttle, JSON.stringify(state))
  } catch {
    // keychain unavailable: throttling then only lives for this process (still enforced below)
  }
}

/** In-process mirror so a failing keychain can't be used to bypass the lockout. */
let memoryThrottle: ThrottleState = EMPTY_THROTTLE

/** The stricter of two views of the throttle (persisted vs in-process). */
function mergeThrottle(a: ThrottleState, b: ThrottleState): ThrottleState {
  return {
    failures: Math.max(a.failures, b.failures),
    lockedUntil: Math.max(a.lockedUntil, b.lockedUntil),
  }
}

/** Test hook. */
export function resetAuthMemory(): void {
  memoryThrottle = EMPTY_THROTTLE
}

/** Seconds left on the current lockout, 0 when attempts are allowed (for the Login screen). */
export async function lockoutRemainingSec(deps: AuthDeps = {}): Promise<number> {
  const secrets = deps.secrets ?? secureStore
  const now = (deps.now ?? Date.now)()
  const cfg = deps.throttle ?? DEFAULT_THROTTLE
  const state = mergeThrottle(await loadThrottle(secrets), memoryThrottle)
  return Math.ceil(lockRemainingMs(state, now, cfg) / 1000)
}

/**
 * Verifies phone + password. Applies throttling (persisted), normalizes the phone, hides whether
 * the number exists, and refuses demo accounts when demo mode is off. Does not mutate app state:
 * on success the caller dispatches the sign-in.
 */
export async function attemptLogin(
  state: DomainState,
  phoneInput: string,
  password: string,
  deps: AuthDeps = {},
): Promise<LoginOutcome> {
  const secrets = deps.secrets ?? secureStore
  const now = (deps.now ?? Date.now)()
  const cfg = deps.throttle ?? DEFAULT_THROTTLE
  const demoMode = deps.demoMode ?? DEMO_MODE
  const verify = deps.verify ?? verifyPassword
  const dummy = deps.dummy ?? dummyVerify

  let throttle = mergeThrottle(await loadThrottle(secrets), memoryThrottle)
  const remaining = lockRemainingMs(throttle, now, cfg)
  if (remaining > 0) {
    return { ok: false, error: lockoutMessage(remaining), retryAfterSec: Math.ceil(remaining / 1000) }
  }

  const phone = normalizePhone(phoneInput)
  const account = phone ? selectStoredUsers(state).find((u) => normalizePhone(u.phone) === phone) : undefined
  const loginable = account && (demoMode || !demoStoredUsers.some((d) => d.id === account.id))

  let ok = false
  if (account && loginable) ok = await verify(password, account.credential)
  else await dummy(password)

  if (ok && account) {
    memoryThrottle = recordSuccess()
    await saveThrottle(secrets, memoryThrottle)
    return { ok: true, userId: account.id }
  }

  throttle = recordFailure(throttle, now, cfg)
  memoryThrottle = throttle
  await saveThrottle(secrets, throttle)
  const left = lockRemainingMs(throttle, now, cfg)
  if (left > 0) return { ok: false, error: lockoutMessage(left), retryAfterSec: Math.ceil(left / 1000) }
  return { ok: false, error: LOGIN_ERROR }
}

/** Looks up a stored account by id (store-internal; includes the hash). */
export function findStoredUser(state: DomainState, userId: string): StoredAccount | undefined {
  return selectStoredUsers(state).find((u) => u.id === userId)
}
