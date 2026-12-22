import type { FastifyReply, FastifyRequest } from 'fastify'
import { parse } from '../../lib/zod.js'
import { createMateriSchema, materiIdParams, updateMateriSchema } from './materi.schemas.js'
import { materiService } from './materi.service.js'

export const materiController = {
  async list(_request: FastifyRequest, reply: FastifyReply) {
    const data = await materiService.list()
    return reply.send({ data })
  },

  async create(request: FastifyRequest, reply: FastifyReply) {
    const input = parse(createMateriSchema, request.body)
    const data = await materiService.create(input)
    return reply.status(201).send({ data })
  },

  async update(request: FastifyRequest, reply: FastifyReply) {
    const { id } = parse(materiIdParams, request.params)
    const input = parse(updateMateriSchema, request.body)
    const data = await materiService.update(id, input)
    return reply.send({ data })
  },

  async remove(request: FastifyRequest, reply: FastifyReply) {
    const { id } = parse(materiIdParams, request.params)
    const data = await materiService.remove(id)
    return reply.send({ data })
  },
}
