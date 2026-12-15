import { demoStoredUsers } from '@/domain/data/seed'
import { createInitialState } from '@/store/initialState'
import { serialize } from '@/store/persistence'
import { hashPassword, hashWithSalt, verifyPassword } from '../credentials'
import { generatePassword } from '../random'
import { validateNewPassword } from '@/domain/validation'

describe('password hashing', () => {
  it('produces a salted hash that is not the password and verifies only the right one', async () => {
    const cred = await hashPassword('Rahasia123')
    expect(cred.hash).toMatch(/^[0-9a-f]{64}$/)
    expect(cred.salt).toMatch(/^[0-9a-f]{32}$/)
    expect(cred.hash).not.toContain('Rahasia123')
    expect(await verifyPassword('Rahasia123', cred)).toBe(true)
    expect(await verifyPassword('rahasia123', cred)).toBe(false)
    expect(await verifyPassword('', cred)).toBe(false)
  })

  it('uses a fresh salt per credential', async () => {
    const [a, b] = await Promise.all([hashPassword('same-pass-1'), hashPassword('same-pass-1')])
    expect(a.salt).not.toBe(b.salt)
    expect(a.hash).not.toBe(b.hash)
  })

  it('honours the stored iteration count', async () => {
    const one = await hashWithSalt('x', 'salt', 1)
    const two = await hashWithSalt('x', 'salt', 2)
    expect(one).not.toBe(two)
  })

  it('bundled demo credentials verify demo123 (keeps seed hashes in sync with the algorithm)', async () => {
    for (const u of demoStoredUsers) {
      expect(await verifyPassword('demo123', u.credential)).toBe(true)
      expect(await verifyPassword('demo124', u.credential)).toBe(false)
    }
  })

  it('no plaintext password appears anywhere in the persisted state', () => {
    const json = serialize(createInitialState())
    expect(json).not.toContain('demo123')
    expect(json).not.toContain('"password"')
  })

  it('generated one-time passwords satisfy the password policy', () => {
    for (let i = 0; i < 50; i++) expect(validateNewPassword(generatePassword())).toEqual({ ok: true })
  })
})
