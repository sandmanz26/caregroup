import { z } from 'zod'
import { validateBirthDate } from '@/domain/validation'

export const roleSchema = z.enum(['jemaat', 'admin', 'coach', 'super_admin'])
export const journeyStageIdSchema = z.enum(['newcomer', 'first', 'second', 'active', 'leader', 'coach'])

export const userDtoSchema = z.object({
  id: z.string().min(1),
  username: z.string().optional(),
  role: roleSchema,
  name: z.string().min(1),
  initials: z.string().min(1),
  phone: z.string().min(1),
  journeyStageId: journeyStageIdSchema,
  careGroupId: z.string().nullable(),
  memberId: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  university: z.string().nullable().optional(),
  birthDate: z.string().nullable().optional(),
})

export const authTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresIn: z.number().int().positive(),
  refreshExpiresAt: z.string().optional(),
})

export const authResponseSchema = z.object({
  user: userDtoSchema,
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresIn: z.number().int().positive(),
  refreshExpiresAt: z.string().optional(),
})

export const loginRequestSchema = z.object({
  phone: z.string().trim().min(1, 'Nomor WA wajib diisi.').max(32),
  password: z.string().min(1, 'Kata sandi wajib diisi.').max(128),
})

export const registerRequestSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80, 'Nama maksimal 80 karakter.'),
  phone: z.string().trim().min(6, 'Nomor WA wajib diisi.').max(32, 'Nomor WA terlalu panjang.'),
})

const monthDaySchema = z.string().superRefine((value, ctx) => {
  const result = validateBirthDate(value)
  if (!result.ok || result.value === null) {
    ctx.addIssue({
      code: 'custom',
      message: result.ok ? 'Tanggal lahir tidak valid.' : result.error,
    })
  }
})

export const updateProfileRequestSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80, 'Nama maksimal 80 karakter.').optional(),
  address: z.string().trim().max(200, 'Alamat maksimal 200 karakter.').nullable().optional(),
  university: z.string().trim().max(100, 'Universitas maksimal 100 karakter.').nullable().optional(),
  birthDate: z.union([monthDaySchema, z.literal(''), z.null()]).optional(),
})

export const changePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi.').max(128),
  newPassword: z
    .string()
    .min(8, 'Kata sandi baru minimal 8 karakter.')
    .max(128, 'Kata sandi maksimal 128 karakter.')
    .regex(/[A-Za-z]/, 'Kata sandi harus mengandung huruf.')
    .regex(/\d/, 'Kata sandi harus mengandung angka.'),
})

export const storedAuthSessionSchema = z.object({
  user: userDtoSchema,
  tokens: authTokensSchema,
  createdAt: z.number().int().nonnegative(),
  lastActiveAt: z.number().int().nonnegative(),
})

export type UserDto = z.infer<typeof userDtoSchema>
export type AuthResponseDto = z.infer<typeof authResponseSchema>
export type AuthTokensDto = z.infer<typeof authTokensSchema>
export type StoredAuthSessionDto = z.infer<typeof storedAuthSessionSchema>
