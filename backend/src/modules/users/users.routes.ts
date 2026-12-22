import type { FastifyInstance } from 'fastify'
import { authenticate, requireRoles } from '../../plugins/auth.js'
import { usersController } from './users.controller.js'

export async function usersRoutes(app: FastifyInstance): Promise<void> {
  // Any signed-in role: edit own profile.
  app.patch('/users/me', { preHandler: authenticate }, usersController.updateMe)

  // Super Admin user management.
  const superAdmin = { preHandler: requireRoles('super_admin') }
  app.get('/users', superAdmin, usersController.list)
  app.post('/users', superAdmin, usersController.create)
  app.get('/users/pending-registrations', superAdmin, usersController.listPending)
  app.post('/users/pending-registrations/:id/approve', superAdmin, usersController.approvePending)
  app.delete('/users/pending-registrations/:id', superAdmin, usersController.rejectPending)
  app.get('/users/:id', superAdmin, usersController.get)
}
