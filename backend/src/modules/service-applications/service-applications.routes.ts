import type { FastifyInstance } from 'fastify'
import { authenticate, requireRoles } from '../../plugins/auth.js'
import { serviceApplicationsController } from './service-applications.controller.js'

export async function serviceApplicationsRoutes(app: FastifyInstance): Promise<void> {
  app.post('/service-applications', { preHandler: authenticate }, serviceApplicationsController.create)
  app.get(
    '/service-applications',
    { preHandler: requireRoles('jemaat', 'admin', 'super_admin') },
    serviceApplicationsController.list,
  )
  app.patch(
    '/service-applications/:id/reviewed',
    { preHandler: requireRoles('admin', 'super_admin') },
    serviceApplicationsController.setReviewed,
  )
}
