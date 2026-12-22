import type { FastifyInstance } from 'fastify'
import { authenticate, requireRoles } from '../../plugins/auth.js'
import { pelayananController } from './pelayanan.controller.js'

export async function pelayananRoutes(app: FastifyInstance): Promise<void> {
  app.get('/pelayanan/checkins/me', { preHandler: authenticate }, pelayananController.myCheckins)
  app.post('/pelayanan/checkins', { preHandler: authenticate }, pelayananController.createCheckin)
  app.get(
    '/pelayanan/checkins',
    { preHandler: requireRoles('admin', 'super_admin') },
    pelayananController.listCheckins,
  )
  app.get('/pelayanan/recap', { preHandler: requireRoles('super_admin') }, pelayananController.recap)
}
