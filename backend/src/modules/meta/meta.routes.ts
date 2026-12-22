import type { FastifyInstance } from 'fastify'
import { metaController } from './meta.controller.js'

export async function metaRoutes(app: FastifyInstance): Promise<void> {
  app.get('/meta', metaController.get)
}
