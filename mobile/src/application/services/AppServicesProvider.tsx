import { createContext, useContext, type ReactNode } from 'react'
import type { AnnouncementRepository } from '@/domain/repositories/AnnouncementRepository'
import type { AuthRepository } from '@/domain/repositories/AuthRepository'
import type { CareGroupRepository } from '@/domain/repositories/CareGroupRepository'
import type { EventRepository } from '@/domain/repositories/EventRepository'
import type { MateriRepository } from '@/domain/repositories/MateriRepository'
import type { MeRepository } from '@/domain/repositories/MeRepository'
import type { PelayananRepository } from '@/domain/repositories/PelayananRepository'
import type { PrayerRepository } from '@/domain/repositories/PrayerRepository'
import type { RenunganRepository } from '@/domain/repositories/RenunganRepository'
import type { ServiceApplicationRepository } from '@/domain/repositories/ServiceApplicationRepository'
import type { SyncService } from '@/domain/repositories/SyncService'
import type { TransferRepository } from '@/domain/repositories/TransferRepository'
import type { UserRepository } from '@/domain/repositories/UserRepository'
import type { MetaRepository } from '@/domain/repositories/MetaRepository'
import type { AuthSessionStore } from '@/application/auth/authSessionStore'

export interface AppServices {
  authRepository: AuthRepository
  sessionStore: AuthSessionStore
  metaRepository: MetaRepository
  careGroupRepository: CareGroupRepository
  meRepository: MeRepository
  eventRepository: EventRepository
  announcementRepository: AnnouncementRepository
  materiRepository: MateriRepository
  renunganRepository: RenunganRepository
  prayerRepository: PrayerRepository
  transferRepository: TransferRepository
  serviceApplicationRepository: ServiceApplicationRepository
  pelayananRepository: PelayananRepository
  userRepository: UserRepository
  syncService: SyncService
}

const AppServicesContext = createContext<AppServices | null>(null)

export function AppServicesProvider({ services, children }: { services: AppServices; children: ReactNode }) {
  return <AppServicesContext.Provider value={services}>{children}</AppServicesContext.Provider>
}

export function useAppServices(): AppServices {
  const context = useContext(AppServicesContext)
  if (!context) throw new Error('useAppServices must be used inside AppServicesProvider')
  return context
}
