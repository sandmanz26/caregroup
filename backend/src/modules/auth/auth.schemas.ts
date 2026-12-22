import { z } from 'zod'
import { passwordSchema, phoneSchema } from '../../lib/schemas.js'

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80, 'Nama maksimal 80 karakter.'),
  phone: phoneSchema,
})

export const loginSchema = z.object({
  phone: z.string().trim().min(1, 'Nomor WA wajib diisi.').max(32),
  password: z.string().min(1, 'Kata sandi wajib diisi.').max(128),
})

export const refreshSchema = z.object({
  refreshToken: z.string().min(20).max(512),
})

export const logoutSchema = z.object({
  refreshToken: z.string().min(20).max(512).optional(),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
  refreshToken: z.string().min(20).max(512).optional(),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type RefreshInput = z.infer<typeof refreshSchema>
export type LogoutInput = z.infer<typeof logoutSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
