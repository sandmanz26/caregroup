// Pure credential helpers (no React / native imports). Hashing itself lives in platform/credentials.ts.
import type { Account, StoredAccount } from './types'

/** Constant-time string comparison (length leak only) to avoid timing differences on hash checks. */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Drops the credential so the account can be handed to screens. */
export function toPublicAccount(account: StoredAccount): Account {
  const { credential: _credential, ...rest } = account
  return rest
}
