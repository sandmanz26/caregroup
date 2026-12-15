/** Pure form validators. Each returns an Indonesian error message, or null when the value is fine. */
import { fieldError, validateBirthDate as validateBirthDateShared } from '@/domain/validation';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function required(value: string, message: string): string | null {
  return value.trim() ? null : message;
}

/** Optional "HH:MM" (24h). */
export function validateTime(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  return TIME_RE.test(v) ? null : 'Gunakan format JJ:MM, misalnya 19:00.';
}

/** Optional "BB-TT" birthday, e.g. 08-20 (real calendar days only). Delegates to the shared domain validator. */
export function validateBirthDate(value: string): string | null {
  return fieldError(validateBirthDateShared(value));
}

export function hasErrors(errors: Record<string, string | null>): boolean {
  return Object.values(errors).some((e) => e !== null);
}
