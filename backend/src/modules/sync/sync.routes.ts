import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../plugins/auth.js'
import { syncController } from './sync.controller.js'

export async function syncRoutes(app: FastifyInstance): Promise<void> {
  const auth = { preHandler: authenticate }
  app.post('/sync/push', auth, syncController.push)
  app.get('/sync/pull', auth, syncController.pull)
}
