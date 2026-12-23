import { z } from 'zod'
import { roleSchema, userDtoSchema } from './auth'

export const managedUserSchema = userDtoSchema.extend({
  isActive: z.boolean().optional(),
  createdAt: z.string().optional(),
})

export const managedUsersListSchema = z.array(managedUserSchema)

export const pendingRegistrationSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  date: z.string(),
})

export const pendingRegistrationListSchema = z.array(pendingRegistrationSchema)

export const createUserRequestSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80),
  phone: z.string().trim().min(6, 'Nomor WA wajib diisi.').max(32),
  role: roleSchema,
  careGroupId: z.string().nullable().optional(),
})

export const approveRegistrationRequestSchema = z.object({ careGroupId: z.string().min(1, 'Pilih Care Group.') })

export const createdUserResultSchema = z.object({
  user: managedUserSchema,
  temporaryPassword: z.string().min(1),
})

export type ManagedUserDto = z.infer<typeof managedUserSchema>
export type PendingRegistrationDto = z.infer<typeof pendingRegistrationSchema>
