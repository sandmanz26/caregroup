/** Client-side session hardening knobs retained from the mobile security model. */
export const AUTH_SESSION_POLICY = {
  /** Signed-in session is dropped after this long without activity (backgrounded or idle). */
  idleTimeoutMs: 30 * 60 * 1000,
  /** Hard cap on a session's age regardless of activity. */
  maxAgeMs: 30 * 24 * 60 * 60 * 1000,
  /** Minimum gap between persisted lastActiveAt writes while foregrounded. */
  touchIntervalMs: 60 * 1000,
} as const
