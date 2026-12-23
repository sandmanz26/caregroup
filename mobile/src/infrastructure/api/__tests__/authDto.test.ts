import { authResponseSchema, loginRequestSchema, updateProfileRequestSchema, userDtoSchema } from '../dto/auth'
import { toAuthTokens, toAuthenticatedUser } from '../mappers/authMapper'

describe('auth DTO + mapper', () => {
  it('validates a login response and maps it to domain user/tokens', () => {
    const parsed = authResponseSchema.parse({
      user: {
        id: 'u_jemaat',
        role: 'jemaat',
        name: 'Calvin Tanto',
        initials: 'CT',
        phone: '081211112222',
        journeyStageId: 'active',
        careGroupId: 'cg1',
        memberId: 'm3',
      },
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresIn: 900,
    })
    const user = toAuthenticatedUser(parsed.user)
    expect(user).toMatchObject({ id: 'u_jemaat', role: 'jemaat', careGroupId: 'cg1', memberId: 'm3' })
    expect(toAuthTokens(parsed)).toMatchObject({ accessToken: 'access', refreshToken: 'refresh', expiresIn: 900 })
  })

  it('accepts optional member profile fields from /auth/me', () => {
    const parsed = userDtoSchema.parse({
      id: 'u1',
      role: 'jemaat',
      name: 'Nina',
      initials: 'N',
      phone: '0813',
      journeyStageId: 'newcomer',
      careGroupId: null,
      memberId: null,
      address: 'Sleman',
      university: 'UII',
      birthDate: '08-20',
    })
    expect(toAuthenticatedUser(parsed)).toMatchObject({ address: 'Sleman', university: 'UII', birthDate: '08-20' })
  })

  it('rejects invalid login/profile input', () => {
    expect(loginRequestSchema.safeParse({ phone: '', password: '' }).success).toBe(false)
    expect(updateProfileRequestSchema.safeParse({ birthDate: '02-30' }).success).toBe(false)
    expect(updateProfileRequestSchema.safeParse({ name: 'Nina', birthDate: '08-20' }).success).toBe(true)
  })
})
