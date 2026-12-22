import type { FastifyReply, FastifyRequest } from 'fastify'
import { requireAuthUser } from '../../plugins/auth.js'
import { parse } from '../../lib/zod.js'
import { createPrayerSchema, prayerIdParams } from './prayers.schemas.js'
import { prayersService } from './prayers.service.js'

export const prayersController = {
  async list(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const data = await prayersService.list(user)
    return reply.send({ data })
  },

  async create(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(createPrayerSchema, request.body)
    const data = await prayersService.create(user, input)
    return reply.status(201).send({ data })
  },

  async pray(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(prayerIdParams, request.params)
    const data = await prayersService.pray(user, id)
    return reply.send({ data })
  },

  async remove(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(prayerIdParams, request.params)
    const data = await prayersService.remove(user, id)
    return reply.send({ data })
  },
}
