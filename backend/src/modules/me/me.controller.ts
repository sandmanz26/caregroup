import type { FastifyReply, FastifyRequest } from 'fastify'
import { requireAuthUser } from '../../plugins/auth.js'
import { parse } from '../../lib/zod.js'
import {
  addInvitationSchema,
  addOtherTrainingSchema,
  milestoneParamsSchema,
  otherTrainingParamsSchema,
  setGrowthDateSchema,
} from './me.schemas.js'
import { meService } from './me.service.js'

export const meController = {
  async journey(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const data = await meService.journey(user)
    return reply.send({ data })
  },

  async growth(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const data = await meService.growth(user)
    return reply.send({ data })
  },

  async setGrowthDate(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { milestoneId } = parse(milestoneParamsSchema, request.params)
    const input = parse(setGrowthDateSchema, request.body)
    const data = await meService.setGrowthDate(user, milestoneId, input)
    return reply.send({ data })
  },

  async addOtherTraining(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(addOtherTrainingSchema, request.body)
    const data = await meService.addOtherTraining(user, input)
    return reply.status(201).send({ data })
  },

  async removeOtherTraining(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(otherTrainingParamsSchema, request.params)
    const data = await meService.removeOtherTraining(user, id)
    return reply.send({ data })
  },

  async invitations(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const data = await meService.invitations(user)
    return reply.send({ data })
  },

  async addInvitation(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(addInvitationSchema, request.body)
    const data = await meService.addInvitation(user, input)
    return reply.status(201).send({ data })
  },
}
