import Constants from 'expo-constants'

/** Reads `extra.demoMode` from app.json / app.config.ts. Defaults to OFF when the flag is missing. */
function readDemoMode(): boolean {
  const extra = (Constants.expoConfig?.extra ?? {}) as { demoMode?: unknown }
  return extra.demoMode === true
}

/**
 * Demo mode: bundled demo accounts can be entered with one tap on the login screen and the
 * "Reset data demo" command is available. Must be OFF in production builds
 * (`SHEMA_DEMO_MODE=false`, set in the EAS `production` profile).
 */
export const DEMO_MODE: boolean = readDemoMode()

/** Session / auth hardening knobs. All durations in milliseconds. */
export const SECURITY = {
  /** Signed-in session is dropped after this long without activity (backgrounded or idle). */
  SESSION_IDLE_TIMEOUT_MS: 30 * 60 * 1000,
  /** Hard cap on a session's age regardless of activity. */
  SESSION_MAX_AGE_MS: 30 * 24 * 60 * 60 * 1000,
  /** Minimum gap between persisted "last active" updates while the app is in the foreground. */
  SESSION_TOUCH_INTERVAL_MS: 60 * 1000,
  /** Failed logins before a lockout starts. */
  LOGIN_MAX_FAILURES: 5,
  /** Lockout length once the limit is hit. Persisted, so restarting the app does not reset it. */
  LOGIN_LOCKOUT_MS: 60 * 1000,
} as const

/**
 * Password hashing parameters — a STAND-IN until server-side authentication exists.
 *
 * The hash is an iterated, salted SHA-256 (expo-crypto) with an app-wide pepper. The pepper ships
 * inside the app bundle, so it is NOT a secret and only prevents trivially pre-computed tables; the
 * real protection must come from the backend (bcrypt / argon2id, server-held pepper, rate limiting).
 * Bumping `iterations` is safe (each credential stores its own count); changing `PEPPER` or
 * `VERSION` invalidates existing hashes (including the bundled demo ones — see
 * src/domain/data/seed.ts and its unit test).
 */
export const PASSWORD_HASH = {
  VERSION: 1,
  ITERATIONS: 2000,
  PEPPER: 'shema.gki-gejayan.v1.client-standin-pepper',
} as const

/** Sync outbox bounds. */
export const SYNC = {
  /** Oldest entries are dropped beyond this (and reported in logs) so the outbox can't grow unbounded. */
  OUTBOX_MAX_ENTRIES: 1000,
} as const

/** Startup guard: the splash screen is hidden after this long even if fonts or storage haven't finished. */
export const STARTUP = {
  SPLASH_TIMEOUT_MS: 8000,
} as const
