import { REDACTED, redactSensitive } from '../redact'

describe('redactSensitive', () => {
  it('redacts credential keys recursively without mutating the input', () => {
    const input = {
      headers: {
        Authorization: 'Bearer secret-token',
        'Content-Type': 'application/json',
      },
      password: 'rahasia',
      nested: {
        accessToken: 'access',
        refreshToken: 'refresh',
        items: [{ newPassword: 'baru' }, { name: 'Shema' }],
      },
    }

    expect(redactSensitive(input)).toEqual({
      headers: {
        Authorization: REDACTED,
        'Content-Type': 'application/json',
      },
      password: REDACTED,
      nested: {
        accessToken: REDACTED,
        refreshToken: REDACTED,
        items: [{ newPassword: REDACTED }, { name: 'Shema' }],
      },
    })
    expect(input.password).toBe('rahasia')
  })

  it('handles circular references and primitives', () => {
    const circular: Record<string, unknown> = { name: 'Shema' }
    circular.self = circular

    expect(redactSensitive(circular)).toEqual({ name: 'Shema', self: '[Circular]' })
    expect(redactSensitive('plain')).toBe('plain')
    expect(redactSensitive(null)).toBeNull()
  })
})
