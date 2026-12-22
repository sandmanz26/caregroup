import type { FastifyInstance } from 'fastify'
import { authenticate, requireRoles } from '../../plugins/auth.js'
import { materiController } from './materi.controller.js'

export async function materiRoutes(app: FastifyInstance): Promise<void> {
  app.get('/materi', { preHandler: authenticate }, materiController.list)
  const superAdmin = { preHandler: requireRoles('super_admin') }
  app.post('/materi', superAdmin, materiController.create)
  app.patch('/materi/:id', superAdmin, materiController.update)
  app.delete('/materi/:id', superAdmin, materiController.remove)
}
