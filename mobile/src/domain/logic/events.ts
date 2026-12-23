import type { DateString, Event, MilestoneId } from '../types'
import { TODAY } from './date'

/** Earliest upcoming event that grants a Shema Growth milestone, if any. */
export function nextMilestoneEvent(
  events: readonly Event[],
  milestoneId: MilestoneId,
  todayStr: DateString = TODAY,
): Event | undefined {
  return events
    .filter((event) => event.milestoneId === milestoneId && event.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date))[0]
}
