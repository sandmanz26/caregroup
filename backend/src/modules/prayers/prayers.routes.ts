import type { FastifyInstance } from 'fastify'
import { requireRoles } from '../../plugins/auth.js'
import { prayersController } from './prayers.controller.js'

export async function prayersRoutes(app: FastifyInstance): Promise<void> {
  // Prayer wall is visible to Super Admin and Coach only (prd.md §4, Decision Log #6/#15).
  const prayerAccess = { preHandler: requireRoles('coach', 'super_admin') }
  app.get('/prayers', prayerAccess, prayersController.list)
  app.post('/prayers', prayerAccess, prayersController.create)
  app.post('/prayers/:id/pray', prayerAccess, prayersController.pray)
  app.delete('/prayers/:id', prayerAccess, prayersController.remove)
}
