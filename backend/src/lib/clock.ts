import { env } from '../env.js'

/**
 * Business clock. `today()` is the calendar day used by business rules (attendance lock, tiers,
 * birthdays, default dates). It can be pinned with APP_TODAY for demo/seed parity; otherwise it
 * uses the real date in APP_TIMEZONE so a UTC server doesn't roll the date at 17:00 WIB.
 */
export const clock = {
  now(): Date {
    return new Date()
  },
  today(): string {
    if (env.APP_TODAY) return env.APP_TODAY
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: env.APP_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    return formatter.format(new Date())
  },
}
