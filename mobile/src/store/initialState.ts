import {
  bibleReadingCheckinSeed,
  careGroupsSeed,
  eventsSeed,
  growthDatesSeed,
  invitationSeed,
  materiSeed,
  otherTrainingSeed,
  pelayananCheckinSeed,
  pendingRegistrationSeed,
  prayerSeed,
  renunganHarianSeed,
  serviceApplicationSeed,
} from '@/domain/data/seed'
import type { DomainState } from '@/domain/types'

/** Fresh demo state built from the seed data. Everything in it is treated as immutable. */
export function createInitialState(): DomainState {
  return {
    authUserId: null,
    registeredUsers: [],
    userOverrides: {},
    pendingRegistrations: pendingRegistrationSeed,
    careGroups: careGroupsSeed,
    transferRequests: [],
    materi: materiSeed,
    events: eventsSeed,
    prayers: prayerSeed,
    prayedIds: [],
    serviceApplications: serviceApplicationSeed,
    pelayananCheckins: pelayananCheckinSeed,
    renunganList: renunganHarianSeed,
    renunganLikedIds: {},
    bibleReadingCheckins: bibleReadingCheckinSeed,
    growthDates: growthDatesSeed,
    otherTrainings: otherTrainingSeed,
    invitations: invitationSeed,
    fontScale: 1,
  }
}
