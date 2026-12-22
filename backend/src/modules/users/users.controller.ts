import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { requireAuthUser } from '../../plugins/auth.js'
import { parse } from '../../lib/zod.js'
import { idSchema } from '../../lib/schemas.js'
import {
  approveRegistrationSchema,
  createUserSchema,
  listUsersQuerySchema,
  updateMeSchema,
} from './users.schemas.js'
import { usersService } from './users.service.js'

const idParams = z.object({ id: idSchema })

export const usersController = {
  async updateMe(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(updateMeSchema, request.body ?? {})
    const result = await usersService.updateMe(user, input)
    return reply.send({ data: result })
  },

  async list(request: FastifyRequest, reply: FastifyReply) {
    const query = parse(listUsersQuerySchema, request.query)
    const result = await usersService.listUsers(query)
    return reply.send({ data: result.items, meta: result.meta })
  },

  async get(request: FastifyRequest, reply: FastifyReply) {
    const { id } = parse(idParams, request.params)
    const result = await usersService.getUser(id)
    return reply.send({ data: result })
  },

  async create(request: FastifyRequest, reply: FastifyReply) {
    const input = parse(createUserSchema, request.body)
    const result = await usersService.createUser(input)
    return reply.status(201).send({ data: result })
  },

  async listPending(request: FastifyRequest, reply: FastifyReply) {
    const result = await usersService.listPendingRegistrations()
    return reply.send({ data: result })
  },

  async approvePending(request: FastifyRequest, reply: FastifyReply) {
    const { id } = parse(idParams, request.params)
    const input = parse(approveRegistrationSchema, request.body)
    const result = await usersService.approvePendingRegistration(id, input)
    return reply.status(201).send({ data: result })
  },

  async rejectPending(request: FastifyRequest, reply: FastifyReply) {
    const { id } = parse(idParams, request.params)
    const result = await usersService.rejectPendingRegistration(id)
    return reply.send({ data: result })
  },
}
