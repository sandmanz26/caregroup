import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../plugins/auth.js'
import { uploadsController } from './uploads.controller.js'

export async function uploadsRoutes(app: FastifyInstance): Promise<void> {
  // Let multer consume the raw multipart stream instead of Fastify's JSON body parser.
  app.addContentTypeParser('multipart/form-data', (_request, payload, done) => {
    done(null, payload)
  })

  app.post('/uploads', { preHandler: authenticate }, uploadsController.create)
  app.get('/uploads/:filename', { preHandler: authenticate }, uploadsController.get)
}
