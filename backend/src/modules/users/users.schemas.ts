import { z } from 'zod'
import { idSchema, monthDaySchema, paginationSchema, phoneSchema } from '../../lib/schemas.js'

export const roleSchema = z.enum(['jemaat', 'admin', 'coach', 'super_admin'])

export const updateMeSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80, 'Nama maksimal 80 karakter.').optional(),
  address: z.string().trim().max(200, 'Alamat maksimal 200 karakter.').nullable().optional(),
  university: z.string().trim().max(100, 'Universitas maksimal 100 karakter.').nullable().optional(),
  birthDate: z.union([monthDaySchema, z.literal(''), z.null()]).optional(),
})

export const listUsersQuerySchema = paginationSchema.extend({
  role: roleSchema.optional(),
  careGroupId: idSchema.optional(),
  search: z.string().trim().min(1).max(120).optional(),
})

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80, 'Nama maksimal 80 karakter.'),
  phone: phoneSchema,
  role: roleSchema.default('jemaat'),
  careGroupId: idSchema.nullable().optional(),
})

export const approveRegistrationSchema = z.object({
  careGroupId: idSchema,
})

export type UpdateMeInput = z.infer<typeof updateMeSchema>
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>
export type CreateUserInput = z.infer<typeof createUserSchema>
export type ApproveRegistrationInput = z.infer<typeof approveRegistrationSchema>
