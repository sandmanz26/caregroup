import Fastify, { type FastifyInstance } from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import { env } from './env.js'
import { healthRoutes } from './modules/health/health.routes.js'
import { registerAudit } from './plugins/audit.js'
import { registerErrorHandler } from './plugins/error-handler.js'
import { apiRoutes } from './routes/index.js'

function corsOrigin(): true | string[] {
  if (env.CORS_ORIGIN.trim() === '*') return true
  return env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

export async function buildApp(): Promise<FastifyInstance> {
  const logger =
    env.NODE_ENV === 'test'
      ? false
      : {
          level: env.LOG_LEVEL,
          ...(env.NODE_ENV === 'development'
            ? {
                transport: {
                  target: 'pino-pretty',
                  options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
                },
              }
            : {}),
        }

  const app = Fastify({
    logger,
    trustProxy: env.NODE_ENV === 'production',
  })

  await app.register(helmet, { crossOriginResourcePolicy: { policy: 'cross-origin' } })
  await app.register(cors, {
    origin: corsOrigin(),
    credentials: false,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
  await app.register(rateLimit, { max: 300, timeWindow: '1 minute' })

  registerErrorHandler(app)
  registerAudit(app)

  await app.register(healthRoutes)
  await app.register(apiRoutes, { prefix: '/api/v1' })

  return app
}
