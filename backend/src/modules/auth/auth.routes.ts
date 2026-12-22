import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../plugins/auth.js'
import { authController } from './auth.controller.js'

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/register', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, authController.register)
  app.post('/login', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, authController.login)
  app.post('/refresh', { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, authController.refresh)
  app.post('/logout', { preHandler: authenticate }, authController.logout)
  app.get('/me', { preHandler: authenticate }, authController.me)
  app.post('/change-password', { preHandler: authenticate }, authController.changePassword)
}
