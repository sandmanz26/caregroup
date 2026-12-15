/**
 * Tiny logger. A no-op outside development (`__DEV__` false), so release builds never write to the
 * device log. Never pass state, personal data (names, phone numbers, prayer text) or credentials to
 * it — log event names and error codes only.
 */
type Fn = (message: string, detail?: unknown) => void

const noop: Fn = () => undefined

function make(level: 'debug' | 'info' | 'warn' | 'error'): Fn {
  if (!__DEV__) return noop
  return (message, detail) => {
    const sink = console[level]
    if (detail === undefined) sink(`[shema] ${message}`)
    else sink(`[shema] ${message}`, detail instanceof Error ? detail.message : detail)
  }
}

export const log = {
  debug: make('debug'),
  info: make('info'),
  warn: make('warn'),
  error: make('error'),
}
