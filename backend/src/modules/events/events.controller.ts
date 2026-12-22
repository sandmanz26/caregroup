import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { requireAuthUser } from '../../plugins/auth.js'
import { idSchema } from '../../lib/schemas.js'
import { parse } from '../../lib/zod.js'
import { createEventSchema, listEventsQuerySchema, updateEventSchema } from './events.schemas.js'
import { eventsService } from './events.service.js'

const idParams = z.object({ id: idSchema })

export const eventsController = {
  async list(request: FastifyRequest, reply: FastifyReply) {
    const query = parse(listEventsQuerySchema, request.query)
    const data = await eventsService.list(query)
    return reply.send({ data })
  },

  async create(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(createEventSchema, request.body)
    const data = await eventsService.create(user, input)
    return reply.status(201).send({ data })
  },

  async update(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const input = parse(updateEventSchema, request.body)
    const data = await eventsService.update(user, id, input)
    return reply.send({ data })
  },

  async remove(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const data = await eventsService.remove(user, id)
    return reply.send({ data })
  },
}
