import type { FastifyReply, FastifyRequest } from 'fastify'
import { requireAuthUser } from '../../plugins/auth.js'
import { parse } from '../../lib/zod.js'
import {
  createCommentSchema,
  createRenunganSchema,
  renunganIdParams,
  updateRenunganSchema,
} from './renungan.schemas.js'
import { renunganService } from './renungan.service.js'

export const renunganController = {
  async list(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const data = await renunganService.list(user)
    return reply.send({ data })
  },

  async detail(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(renunganIdParams, request.params)
    const data = await renunganService.detail(user, id)
    return reply.send({ data })
  },

  async toggleLike(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(renunganIdParams, request.params)
    const data = await renunganService.toggleLike(user, id)
    return reply.send({ data })
  },

  async addComment(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(renunganIdParams, request.params)
    const input = parse(createCommentSchema, request.body)
    const data = await renunganService.addComment(user, id, input)
    return reply.status(201).send({ data })
  },

  async checkin(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(renunganIdParams, request.params)
    const data = await renunganService.checkin(user, id)
    return reply.send({ data })
  },

  async create(request: FastifyRequest, reply: FastifyReply) {
    const input = parse(createRenunganSchema, request.body)
    const data = await renunganService.create(input)
    return reply.status(201).send({ data })
  },

  async update(request: FastifyRequest, reply: FastifyReply) {
    const { id } = parse(renunganIdParams, request.params)
    const input = parse(updateRenunganSchema, request.body)
    const data = await renunganService.update(id, input)
    return reply.send({ data })
  },

  async remove(request: FastifyRequest, reply: FastifyReply) {
    const { id } = parse(renunganIdParams, request.params)
    const data = await renunganService.remove(id)
    return reply.send({ data })
  },
}
