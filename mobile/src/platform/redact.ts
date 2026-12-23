/** Marks values hidden before they are sent to development tooling such as Reactotron. */
export const REDACTED = '[REDACTED]'

const SENSITIVE_KEY_PATTERN = /(password|passcode|token|secret|authorization|cookie)/i

function redactValue(value: unknown, ancestors: WeakSet<object>): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, ancestors))
  }
  if (value !== null && typeof value === 'object') {
    if (ancestors.has(value)) return '[Circular]'
    ancestors.add(value)
    const result: Record<string, unknown> = {}
    for (const [key, child] of Object.entries(value)) {
      result[key] = SENSITIVE_KEY_PATTERN.test(key) ? REDACTED : redactValue(child, ancestors)
    }
    ancestors.delete(value)
    return result
  }
  return value
}

/**
 * Returns a copy of a JSON-like value with credential fields replaced by `[REDACTED]`.
 * Never mutates the input and tolerates circular references.
 */
export function redactSensitive<T>(value: T): T {
  return redactValue(value, new WeakSet<object>()) as T
}
