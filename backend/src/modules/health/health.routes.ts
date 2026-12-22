import type { FastifyInstance } from 'fastify'
import { prisma } from '../../infra/prisma.js'

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async (_request, reply) => {
    return reply.send({
      data: {
        status: 'ok',
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
      },
    })
  })

  app.get('/health/ready', async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`
      return reply.send({ data: { status: 'ready', database: 'up' } })
    } catch {
      return reply.status(503).send({
        error: { code: 'NOT_READY', message: 'Database belum siap.' },
      })
    }
  })
}
