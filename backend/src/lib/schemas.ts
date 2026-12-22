import { z } from 'zod'
import { isValidDateOnly, isValidMonthDay } from '../domain/date.js'
import { normalizePhone } from '../domain/validation.js'

export const idSchema = z.string().trim().min(1).max(64)

export const phoneSchema = z
  .string()
  .trim()
  .min(6, 'Nomor WA wajib diisi.')
  .max(32, 'Nomor WA terlalu panjang.')
  .refine((value) => normalizePhone(value) !== null, {
    message: 'Nomor WA tidak valid. Contoh: 0812-3456-7890 atau +62 812 3456 7890.',
  })

export const passwordSchema = z
  .string()
  .min(8, 'Kata sandi baru minimal 8 karakter.')
  .max(128, 'Kata sandi maksimal 128 karakter.')
  .regex(/[A-Za-z]/, 'Kata sandi harus mengandung huruf.')
  .regex(/\d/, 'Kata sandi harus mengandung angka.')

export const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal harus berformat YYYY-MM-DD.')
  .refine((value) => isValidDateOnly(value), 'Tanggal tidak ada di kalender.')

export const monthDaySchema = z
  .string()
  .regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'Tanggal lahir harus berformat BB-TT, misalnya 08-20.')
  .refine((value) => isValidMonthDay(value), 'Tanggal lahir tidak ada di kalender, periksa bulan dan harinya.')

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

export type Pagination = z.infer<typeof paginationSchema>

export function buildMeta(pagination: Pagination, total: number) {
  return {
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pagination.pageSize)),
  }
}

export function paginationSkip(pagination: Pagination): number {
  return (pagination.page - 1) * pagination.pageSize
}

/** Empty query string -> undefined (useful for optional filters from URL query). */
export const optionalQueryString = z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().trim().min(1).max(120).optional())

export const emptyToUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' || v === null || v === undefined ? undefined : v), schema)
