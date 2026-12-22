import type { FastifyReply, FastifyRequest } from 'fastify'
import { parse } from '../../lib/zod.js'
import {
  announcementIdParams,
  createAnnouncementSchema,
  updateAnnouncementSchema,
} from './announcements.schemas.js'
import { announcementsService } from './announcements.service.js'

export const announcementsController = {
  async list(_request: FastifyRequest, reply: FastifyReply) {
    const data = await announcementsService.list()
    return reply.send({ data })
  },

  async create(request: FastifyRequest, reply: FastifyReply) {
    const input = parse(createAnnouncementSchema, request.body)
    const data = await announcementsService.create(input)
    return reply.status(201).send({ data })
  },

  async update(request: FastifyRequest, reply: FastifyReply) {
    const { id } = parse(announcementIdParams, request.params)
    const input = parse(updateAnnouncementSchema, request.body)
    const data = await announcementsService.update(id, input)
    return reply.send({ data })
  },

  async remove(request: FastifyRequest, reply: FastifyReply) {
    const { id } = parse(announcementIdParams, request.params)
    const data = await announcementsService.remove(id)
    return reply.send({ data })
  },
}
