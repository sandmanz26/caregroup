import type { FastifyReply, FastifyRequest } from 'fastify'
import { requireAuthUser } from '../../plugins/auth.js'
import { parse } from '../../lib/zod.js'
import {
  applicationIdParams,
  createServiceApplicationSchema,
  listServiceApplicationsQuerySchema,
  updateReviewedSchema,
} from './service-applications.schemas.js'
import { serviceApplicationsService } from './service-applications.service.js'

export const serviceApplicationsController = {
  async create(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(createServiceApplicationSchema, request.body)
    const data = await serviceApplicationsService.create(user, input)
    return reply.status(201).send({ data })
  },

  async list(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const query = parse(listServiceApplicationsQuerySchema, request.query)
    const result = await serviceApplicationsService.list(user, query)
    return reply.send({ data: result.items, meta: result.meta })
  },

  async setReviewed(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(applicationIdParams, request.params)
    const input = parse(updateReviewedSchema, request.body)
    const data = await serviceApplicationsService.setReviewed(user, id, input)
    return reply.send({ data })
  },
}
