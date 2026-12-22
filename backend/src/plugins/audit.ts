import type { FastifyInstance } from 'fastify'
import { prisma } from '../infra/prisma.js'
import { bumpSyncRevision } from '../modules/sync/sync-revision.js'

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/**
 * Lightweight audit trail for authenticated mutations: who, what route, when, from where.
 * Body/params are deliberately NOT stored (no PII or secrets in audit metadata). Fire-and-forget
 * so auditing never adds latency to the response.
 */
export function registerAudit(app: FastifyInstance): void {
  // Advance the offline-sync cursor before the response leaves the server. Sync push bumps once
  // itself after applying entries, so it is skipped here to avoid a double increment.
  app.addHook('onSend', async (request, reply, payload) => {
    if (!MUTATING_METHODS.has(request.method)) return payload
    if (!request.authUser) return payload
    if (reply.statusCode >= 400) return payload
    if (request.url.startsWith('/api/v1/sync/')) return payload
    try {
      await bumpSyncRevision()
    } catch (error) {
      request.log.warn({ err: error }, 'sync revision bump failed')
    }
    return payload
  })

  app.addHook('onResponse', (request, reply) => {
    if (!MUTATING_METHODS.has(request.method)) return
    const user = request.authUser
    if (!user) return

    const routeUrl =
      (request as { routeOptions?: { url?: string } }).routeOptions?.url ?? request.url.split('?')[0] ?? ''
    const userAgent = request.headers['user-agent']

    void prisma.auditLog
      .create({
        data: {
          userId: user.id,
          action: `${request.method} ${routeUrl}`.slice(0, 120),
          method: request.method,
          path: routeUrl.slice(0, 255),
          statusCode: reply.statusCode,
          ip: request.ip ? request.ip.slice(0, 64) : null,
          userAgent: typeof userAgent === 'string' ? userAgent.slice(0, 255) : null,
        },
      })
      .catch((error: unknown) => {
        request.log.warn({ err: error }, 'audit log write failed')
      })
  })
}
