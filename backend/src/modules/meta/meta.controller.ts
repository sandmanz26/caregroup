import type { FastifyReply, FastifyRequest } from 'fastify'
import { metaService } from './meta.service.js'

export const metaController = {
  async get(_request: FastifyRequest, reply: FastifyReply) {
    return reply.send({ data: metaService.get() })
  },
}
