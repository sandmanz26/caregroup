import type { FastifyInstance } from 'fastify'
import { authenticate, requireRoles } from '../../plugins/auth.js'
import { renunganController } from './renungan.controller.js'

export async function renunganRoutes(app: FastifyInstance): Promise<void> {
  app.get('/renungan', { preHandler: authenticate }, renunganController.list)
  app.get('/renungan/:id', { preHandler: authenticate }, renunganController.detail)
  app.post('/renungan/:id/like', { preHandler: authenticate }, renunganController.toggleLike)
  app.post('/renungan/:id/comments', { preHandler: authenticate }, renunganController.addComment)
  app.post('/renungan/:id/checkin', { preHandler: authenticate }, renunganController.checkin)

  const superAdmin = { preHandler: requireRoles('super_admin') }
  app.post('/renungan', superAdmin, renunganController.create)
  app.patch('/renungan/:id', superAdmin, renunganController.update)
  app.delete('/renungan/:id', superAdmin, renunganController.remove)
}
