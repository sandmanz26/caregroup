import type { FastifyInstance } from 'fastify'
import { authenticate, requireRoles } from '../../plugins/auth.js'
import { transfersController } from './transfers.controller.js'

export async function transfersRoutes(app: FastifyInstance): Promise<void> {
  app.post('/transfer-requests', { preHandler: requireRoles('admin') }, transfersController.create)
  app.get('/transfer-requests/me', { preHandler: authenticate }, transfersController.mine)
  app.get('/transfer-requests', { preHandler: requireRoles('admin', 'super_admin') }, transfersController.list)
  app.patch('/transfer-requests/:id', { preHandler: requireRoles('super_admin') }, transfersController.resolve)
}
