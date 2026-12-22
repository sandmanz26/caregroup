import { argon2id, hash as argon2Hash, verify as argon2Verify, type HashOptions } from 'argon2'
import { randomInt } from 'node:crypto'

/**
 * Password hashing with Argon2id (OWASP baseline: 19 MiB memory, 2 iterations, 1 lane).
 * Hashing happens ONLY here; the database stores only `passwordHash`.
 */
const ARGON2_OPTIONS: HashOptions = {
  type: argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
}

export async function hashPassword(plain: string): Promise<string> {
  return argon2Hash(plain, { ...ARGON2_OPTIONS, raw: false })
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2Verify(hash, plain)
  } catch {
    return false
  }
}

// A real hash of a random throwaway password, computed lazily once. Verifying against it when an
// account doesn't exist keeps response timing similar and prevents account enumeration.
let dummyHash: Promise<string> | null = null

export async function dummyVerify(plain: string): Promise<void> {
  dummyHash ??= hashPassword(`dummy-${randomInt(1e9)}-${Date.now()}`)
  await verifyPassword(await dummyHash, plain)
}

const LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS = '23456789'
const ALL = LETTERS + DIGITS

function pick(alphabet: string): string {
  return alphabet.charAt(randomInt(alphabet.length))
}

/**
 * One-time temporary password for new accounts: always has letters + digits, avoids look-alike
 * characters, and is shuffled so positions are not predictable. CSPRNG via node:crypto.
 */
export function generateTemporaryPassword(length = 10): string {
  const chars = [pick(LETTERS), pick(DIGITS)]
  while (chars.length < length) chars.push(pick(ALL))
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    const tmp = chars[i] as string
    chars[i] = chars[j] as string
    chars[j] = tmp
  }
  return chars.join('')
}
