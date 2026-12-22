import type { FastifyInstance } from 'fastify'
import { announcementsRoutes } from '../modules/announcements/announcements.routes.js'
import { authRoutes } from '../modules/auth/auth.routes.js'
import { careGroupsRoutes } from '../modules/care-groups/care-groups.routes.js'
import { eventsRoutes } from '../modules/events/events.routes.js'
import { materiRoutes } from '../modules/materi/materi.routes.js'
import { meRoutes } from '../modules/me/me.routes.js'
import { metaRoutes } from '../modules/meta/meta.routes.js'
import { pelayananRoutes } from '../modules/pelayanan/pelayanan.routes.js'
import { prayersRoutes } from '../modules/prayers/prayers.routes.js'
import { renunganRoutes } from '../modules/renungan/renungan.routes.js'
import { serviceApplicationsRoutes } from '../modules/service-applications/service-applications.routes.js'
import { syncRoutes } from '../modules/sync/sync.routes.js'
import { uploadsRoutes } from '../modules/uploads/uploads.routes.js'
import { transfersRoutes } from '../modules/transfers/transfers.routes.js'
import { usersRoutes } from '../modules/users/users.routes.js'

/** All API v1 routers. Mounted under /api/v1 by app.ts. */
export async function apiRoutes(app: FastifyInstance): Promise<void> {
  await app.register(authRoutes, { prefix: '/auth' })
  await app.register(usersRoutes)
  await app.register(careGroupsRoutes)
  await app.register(transfersRoutes)
  await app.register(eventsRoutes)
  await app.register(renunganRoutes)
  await app.register(materiRoutes)
  await app.register(announcementsRoutes)
  await app.register(prayersRoutes)
  await app.register(pelayananRoutes)
  await app.register(serviceApplicationsRoutes)
  await app.register(meRoutes)
  await app.register(metaRoutes)
  await app.register(syncRoutes)
  await app.register(uploadsRoutes)
}
