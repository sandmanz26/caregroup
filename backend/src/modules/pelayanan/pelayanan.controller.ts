import type { FastifyReply, FastifyRequest } from 'fastify'
import { requireAuthUser } from '../../plugins/auth.js'
import { parse } from '../../lib/zod.js'
import {
  createPelayananCheckinSchema,
  listPelayananCheckinsQuerySchema,
  recapQuerySchema,
} from './pelayanan.schemas.js'
import { pelayananService } from './pelayanan.service.js'

export const pelayananController = {
  async myCheckins(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const data = await pelayananService.myCheckins(user)
    return reply.send({ data })
  },

  async createCheckin(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(createPelayananCheckinSchema, request.body)
    const data = await pelayananService.createCheckin(user, input)
    return reply.status(201).send({ data })
  },

  async listCheckins(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const query = parse(listPelayananCheckinsQuerySchema, request.query)
    const result = await pelayananService.listCheckins(user, query)
    return reply.send({ data: result.items, meta: result.meta })
  },

  async recap(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const query = parse(recapQuerySchema, request.query)
    const data = await pelayananService.recap(user, query)
    return reply.send({ data })
  },
}
