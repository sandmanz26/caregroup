import type { ZodType } from 'zod'
import { BadRequestError } from './errors.js'

/**
 * Parses untrusted input with a Zod schema and throws a consistent 400 error with
 * field-level details when validation fails. Controllers call this; services only
 * ever receive typed, validated data.
 */
export function parse<T>(schema: ZodType<T>, data: unknown, message = 'Data yang dikirim tidak valid.'): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new BadRequestError(
      message,
      'VALIDATION_ERROR',
      result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
        code: issue.code,
      })),
    )
  }
  return result.data
}
