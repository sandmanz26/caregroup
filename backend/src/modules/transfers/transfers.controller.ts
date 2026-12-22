import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { requireAuthUser } from '../../plugins/auth.js'
import { idSchema } from '../../lib/schemas.js'
import { parse } from '../../lib/zod.js'
import {
  createTransferRequestSchema,
  listTransferRequestsQuerySchema,
  resolveTransferRequestSchema,
} from './transfers.schemas.js'
import { transfersService } from './transfers.service.js'

const idParams = z.object({ id: idSchema })

export const transfersController = {
  async create(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(createTransferRequestSchema, request.body)
    const data = await transfersService.create(user, input)
    return reply.status(201).send({ data })
  },

  async mine(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const data = await transfersService.listMine(user)
    return reply.send({ data })
  },

  async list(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const query = parse(listTransferRequestsQuerySchema, request.query)
    const data = await transfersService.list(user, query)
    return reply.send({ data })
  },

  async resolve(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const input = parse(resolveTransferRequestSchema, request.body)
    const data = await transfersService.resolve(user, id, input)
    return reply.send({ data })
  },
}
