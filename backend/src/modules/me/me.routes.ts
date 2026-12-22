import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../plugins/auth.js'
import { meController } from './me.controller.js'

export async function meRoutes(app: FastifyInstance): Promise<void> {
  const auth = { preHandler: authenticate }
  app.get('/me/journey', auth, meController.journey)
  app.get('/me/growth', auth, meController.growth)
  app.put('/me/growth/:milestoneId', auth, meController.setGrowthDate)
  app.post('/me/other-trainings', auth, meController.addOtherTraining)
  app.delete('/me/other-trainings/:id', auth, meController.removeOtherTraining)
  app.get('/me/invitations', auth, meController.invitations)
  app.post('/me/invitations', auth, meController.addInvitation)
}
