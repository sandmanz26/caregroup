import type { FastifyInstance } from 'fastify'
import { authenticate, requireRoles } from '../../plugins/auth.js'
import { eventsController } from './events.controller.js'

export async function eventsRoutes(app: FastifyInstance): Promise<void> {
  const staff = { preHandler: requireRoles('admin', 'coach', 'super_admin') }
  // Read-only access for every signed-in role (needed for member Growth milestones); writes stay staff-only.
  app.get('/events', { preHandler: authenticate }, eventsController.list)
  app.post('/events', staff, eventsController.create)
  app.patch('/events/:id', staff, eventsController.update)
  app.delete('/events/:id', staff, eventsController.remove)
}
