import { getRandomBytes } from 'expo-crypto'

/** Uniform integer in [0, max) from the OS CSPRNG (rejection sampling, no modulo bias). */
export function randomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 256) throw new RangeError('randomInt: max must be 1..256')
  const limit = 256 - (256 % max)
  for (;;) {
    const byte = getRandomBytes(1)[0] ?? 0
    if (byte < limit) return byte % max
  }
}

const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
const LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS = '23456789'

export function randomString(length: number, alphabet: string = ID_ALPHABET): string {
  let out = ''
  for (let i = 0; i < length; i++) out += alphabet.charAt(randomInt(alphabet.length))
  return out
}

/**
 * One-time password handed to a member: always satisfies the password policy (letters + digits),
 * avoids look-alike characters, and is shuffled so the digit/letter positions aren't predictable.
 */
export function generatePassword(length = 10): string {
  const chars = [
    randomString(1, LETTERS),
    randomString(1, DIGITS),
    ...Array.from({ length: length - 2 }, () => randomString(1, LETTERS + DIGITS)),
  ]
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    const tmp = chars[i] as string
    chars[i] = chars[j] as string
    chars[j] = tmp
  }
  return chars.join('')
}

/** 256-bit hex string (64 chars). */
export function randomHex(bytes: number): string {
  return Array.from(getRandomBytes(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}
