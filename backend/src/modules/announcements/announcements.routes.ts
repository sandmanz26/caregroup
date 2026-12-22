import type { FastifyInstance } from 'fastify'
import { authenticate, requireRoles } from '../../plugins/auth.js'
import { announcementsController } from './announcements.controller.js'

export async function announcementsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/announcements', { preHandler: authenticate }, announcementsController.list)
  const superAdmin = { preHandler: requireRoles('super_admin') }
  app.post('/announcements', superAdmin, announcementsController.create)
  app.patch('/announcements/:id', superAdmin, announcementsController.update)
  app.delete('/announcements/:id', superAdmin, announcementsController.remove)
}
