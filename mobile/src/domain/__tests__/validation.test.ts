import {
  LIMITS,
  clampText,
  cleanText,
  fieldError,
  isValidMonthDay,
  normalizePhone,
  phoneError,
  samePhone,
  validateBirthDate,
  validateName,
  validateNewPassword,
  validatePhone,
  validateText,
} from '../validation'

describe('normalizePhone', () => {
  it.each([
    ['0812-3456-7890', '081234567890'],
    ['0812 3456 7890', '081234567890'],
    ['+62 812-3456-7890', '081234567890'],
    ['6281234567890', '081234567890'],
    ['(0812) 3456.7890', '081234567890'],
    ['81234567890', '081234567890'],
  ])('accepts %s', (input, expected) => expect(normalizePhone(input)).toBe(expected))

  it.each(['', '   ', 'abc', '0812-ABC-1234', '+1 415 555 2671', '0812', '0'.padEnd(20, '1'), '08123; DROP', null, 12345])(
    'rejects %p',
    (input) => expect(normalizePhone(input)).toBeNull(),
  )

  it('validatePhone returns an Indonesian error', () => {
    expect(validatePhone('12')).toEqual({ ok: false, error: expect.stringContaining('Nomor WA tidak valid') })
    expect(validatePhone('+62 812 1111 2222')).toEqual({ ok: true, value: '081211112222' })
  })

  it('samePhone ignores formatting and prefix', () => {
    expect(samePhone('0812-1111-2222', '+6281211112222')).toBe(true)
    expect(samePhone('0812-1111-2222', '0812-1111-2223')).toBe(false)
    expect(samePhone('x', 'x')).toBe(false)
  })
})

describe('text validators', () => {
  it('cleans control and bidi characters and collapses whitespace', () => {
    expect(cleanText('  Budi\u0000 ‮Santoso\n\t ')).toBe('Budi Santoso')
    expect(cleanText('a\nb', { multiline: true })).toBe('a\nb')
    expect(cleanText(42 as unknown)).toBe('')
  })

  it('validateName enforces 2..80 characters', () => {
    expect(validateName('A')).toMatchObject({ ok: false })
    expect(validateName('x'.repeat(LIMITS.name + 1))).toMatchObject({ ok: false })
    expect(validateName('  Rina  Wijayanti ')).toEqual({ ok: true, value: 'Rina Wijayanti' })
  })

  it('validateText handles required / optional / max', () => {
    expect(validateText('  ', 'Isi', 10)).toEqual({ ok: false, error: 'Isi tidak boleh kosong.' })
    expect(validateText('', 'Isi', 10, { required: false })).toEqual({ ok: true, value: '' })
    expect(validateText('x'.repeat(11), 'Isi', 10)).toEqual({ ok: false, error: 'Isi maksimal 10 karakter.' })
  })

  it('clampText truncates', () => {
    expect(clampText('x'.repeat(50), 10)).toHaveLength(10)
  })

  it('validateBirthDate accepts MM-DD or empty', () => {
    expect(validateBirthDate('08-20')).toEqual({ ok: true, value: '08-20' })
    expect(validateBirthDate(' ')).toEqual({ ok: true, value: null })
    expect(validateBirthDate('13-40')).toMatchObject({ ok: false })
  })
})

describe('validateNewPassword', () => {
  it('requires 8+ chars with a letter and a digit', () => {
    expect(validateNewPassword('abc1')).toMatchObject({ ok: false })
    expect(validateNewPassword('abcdefgh')).toMatchObject({ ok: false, error: expect.stringContaining('huruf dan angka') })
    expect(validateNewPassword('12345678')).toMatchObject({ ok: false })
    expect(validateNewPassword('abcdefg1')).toEqual({ ok: true })
    expect(validateNewPassword('x1'.repeat(70))).toMatchObject({ ok: false })
  })

  it('demo123 (7 chars) is not valid for NEW passwords — it only exists as a seed/demo hash', () => {
    expect(validateNewPassword('demo123')).toMatchObject({ ok: false })
  })
})

describe('birth date: real calendar days', () => {
  it.each(['02-30', '02-31', '04-31', '06-31', '09-31', '11-31', '00-10', '13-01', '08-32', '8-5'])('rejects %s', (v) => {
    expect(validateBirthDate(v)).toMatchObject({ ok: false })
  })
  it.each(['01-31', '02-28', '02-29', '04-30', '12-31', '08-20'])('accepts %s', (v) => {
    expect(validateBirthDate(v)).toEqual({ ok: true, value: v })
  })
  it('keeps empty as null and gives distinct messages for format vs calendar errors', () => {
    expect(validateBirthDate('  ')).toEqual({ ok: true, value: null })
    expect(validateBirthDate('02-31')).toEqual({ ok: false, error: expect.stringContaining('tidak ada di kalender') })
    expect(validateBirthDate('abc')).toEqual({ ok: false, error: expect.stringContaining('BB-TT') })
  })
  it('isValidMonthDay and the form-level helpers', () => {
    expect(isValidMonthDay('02-29')).toBe(true)
    expect(isValidMonthDay('02-30')).toBe(false)
    expect(fieldError(validateBirthDate('02-30'))).toEqual(expect.any(String))
    expect(fieldError(validateBirthDate(''))).toBeNull()
  })
})

describe('phoneError (inline form error)', () => {
  it('required by default, optional on request', () => {
    expect(phoneError('')).toBe('Nomor WA wajib diisi.')
    expect(phoneError('   ', { required: false })).toBeNull()
    expect(phoneError('12')).toContain('Nomor WA tidak valid')
    expect(phoneError('0812-3456-7890')).toBeNull()
    expect(phoneError('+62 812 3456 7890', { required: false })).toBeNull()
  })
})
