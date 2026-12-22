import type { FastifyReply, FastifyRequest } from 'fastify'
import { requireAuthUser } from '../../plugins/auth.js'
import { parse } from '../../lib/zod.js'
import { syncPullQuerySchema, syncPushSchema } from './sync.schemas.js'
import { syncService } from './sync.service.js'

export const syncController = {
  async push(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(syncPushSchema, request.body ?? {})
    const data = await syncService.push(user, input)
    return reply.send({ data })
  },

  async pull(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const query = parse(syncPullQuerySchema, request.query ?? {})
    const data = await syncService.pull(user, query)
    return reply.send({ data })
  },
}
