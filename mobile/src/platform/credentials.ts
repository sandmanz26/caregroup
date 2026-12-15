import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto'
import { constantTimeEqual } from '@/domain/credentials'
import type { PasswordCredential } from '@/domain/types'
import { PASSWORD_HASH } from './config'
import { randomHex } from './random'

/**
 * Salted, iterated SHA-256 with an app-wide pepper — a client-side STAND-IN until server auth
 * (bcrypt / argon2id) exists. See config.ts PASSWORD_HASH and SECURITY.md.
 *
 *   h0 = SHA256( "<v>:<pepper>:<salt>:<password>" )
 *   hi = SHA256( "<h(i-1)>:<salt>" )      for i = 1 .. iterations-1
 */
async function sha256Hex(data: string): Promise<string> {
  return digestStringAsync(CryptoDigestAlgorithm.SHA256, data)
}

export async function hashWithSalt(
  password: string,
  salt: string,
  iterations: number,
  version: number = PASSWORD_HASH.VERSION,
): Promise<string> {
  let h = await sha256Hex(`${version}:${PASSWORD_HASH.PEPPER}:${salt}:${password}`)
  for (let i = 1; i < iterations; i++) h = await sha256Hex(`${h}:${salt}`)
  return h
}

/** New credential with a fresh random 128-bit salt. */
export async function hashPassword(password: string): Promise<PasswordCredential> {
  const salt = randomHex(16)
  const iterations = PASSWORD_HASH.ITERATIONS
  const hash = await hashWithSalt(password, salt, iterations)
  return { v: PASSWORD_HASH.VERSION, salt, hash, iterations }
}

export async function verifyPassword(password: string, credential: PasswordCredential): Promise<boolean> {
  const hash = await hashWithSalt(password, credential.salt, credential.iterations, credential.v)
  return constantTimeEqual(hash, credential.hash)
}

/**
 * Burns roughly the same time as a real verification. Run when the phone number doesn't exist so
 * response timing doesn't reveal whether an account exists.
 */
export async function dummyVerify(password: string): Promise<void> {
  await hashWithSalt(password, '0'.repeat(32), PASSWORD_HASH.ITERATIONS)
}
