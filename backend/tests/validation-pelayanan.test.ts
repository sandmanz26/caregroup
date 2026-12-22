import { describe, expect, it } from 'vitest'
import { computeServiceRecap, canApplyForPelayanan } from '../src/domain/pelayanan.js'
import {
  clampText,
  cleanText,
  initialsOf,
  normalizePhone,
  validateBirthDate,
  validateName,
  validateNewPassword,
  validatePhone,
} from '../src/domain/validation.js'
import { hashPassword, verifyPassword, generateTemporaryPassword } from '../src/lib/password.js'

describe('phone & text validation', () => {
  it('normalizes Indonesian phone formats to 0…', () => {
    expect(normalizePhone('+62 812-3456-7890')).toBe('081234567890')
    expect(normalizePhone('6281234567890')).toBe('081234567890')
    expect(normalizePhone('812 3456 7890')).toBe('081234567890')
    expect(normalizePhone('081234567890')).toBe('081234567890')
    expect(normalizePhone('abc')).toBeNull()
    expect(normalizePhone('0812')).toBeNull()
    expect(normalizePhone('+1 555 123 4567')).toBeNull()
  })

  it('validates names, dates of birth and new passwords', () => {
    expect(validateName(' Calvin ')).toEqual({ ok: true, value: 'Calvin' })
    expect(validateName('C').ok).toBe(false)
    expect(validateBirthDate('02-30').ok).toBe(false)
    expect(validateBirthDate('08-25')).toEqual({ ok: true, value: '08-25' })
    expect(validateBirthDate('')).toEqual({ ok: true, value: null })
    expect(validatePhone('0812-3456-7890').ok).toBe(true)
    expect(validateNewPassword('short1').ok).toBe(false)
    expect(validateNewPassword('abcdefgh').ok).toBe(false)
    expect(validateNewPassword('abcd1234').ok).toBe(true)
  })

  it('cleans control characters and builds initials', () => {
    expect(cleanText('  Calvin\u0000  Tanto ')).toBe('Calvin Tanto')
    expect(clampText('abcdef', 3)).toBe('abc')
    expect(initialsOf('Calvin Tanto')).toBe('CT')
    expect(initialsOf('Pdt. Budi Santoso')).toBe('PB')
  })
})

describe('pelayanan rules', () => {
  it('computes the service recap by distinct people per bidang', () => {
    const recap = computeServiceRecap([
      { memberId: 'm3', memberName: 'Calvin', careGroupName: 'CG1', roleName: 'Usher', date: '2026-08-09' },
      { memberId: 'm4', memberName: 'Dinda', careGroupName: 'CG1', roleName: 'Usher', date: '2026-08-09' },
      { memberId: 'm3', memberName: 'Calvin', careGroupName: 'CG1', roleName: 'Usher', date: '2026-08-02' },
      { memberId: 'm3', memberName: 'Calvin', careGroupName: 'CG1', roleName: 'Multimedia', date: '2026-08-09' },
    ])
    expect(recap.map((r) => [r.roleName, r.memberCount, r.totalCheckins])).toEqual([
      ['Usher', 2, 3],
      ['Multimedia', 1, 1],
    ])
    const usher = recap[0]!
    expect(usher.members.find((m) => m.memberId === 'm3')?.last).toBe('2026-08-09')
  })

  it('gates Ajukan Pelayanan to jemaat at Member Care Group stage or later', () => {
    expect(canApplyForPelayanan({ role: 'jemaat', journeyStageId: 'active' })).toBe(true)
    expect(canApplyForPelayanan({ role: 'jemaat', journeyStageId: 'leader' })).toBe(true)
    expect(canApplyForPelayanan({ role: 'jemaat', journeyStageId: 'newcomer' })).toBe(false)
    expect(canApplyForPelayanan({ role: 'admin', journeyStageId: 'active' })).toBe(false)
  })
})

describe('password hashing (Argon2id)', () => {
  it('hashes and verifies without storing plaintext', async () => {
    const hash = await hashPassword('Rahasia123')
    expect(hash).not.toContain('Rahasia123')
    expect(hash.startsWith('$argon2id$')).toBe(true)
    expect(await verifyPassword(hash, 'Rahasia123')).toBe(true)
    expect(await verifyPassword(hash, 'Salah123')).toBe(false)
  })

  it('generates temporary passwords that satisfy the policy', () => {
    for (let i = 0; i < 20; i++) {
      const password = generateTemporaryPassword(10)
      expect(password).toHaveLength(10)
      expect(/[A-Za-z]/.test(password)).toBe(true)
      expect(/\d/.test(password)).toBe(true)
      expect(validateNewPassword(password).ok).toBe(true)
    }
  })
})
