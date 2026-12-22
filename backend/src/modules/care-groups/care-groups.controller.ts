import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { requireAuthUser } from '../../plugins/auth.js'
import { idSchema } from '../../lib/schemas.js'
import { parse } from '../../lib/zod.js'
import {
  activityPhotoSchema,
  addMemberSchema,
  assignCoachSchema,
  assignLeaderSchema,
  attendanceSchema,
  createCareGroupSchema,
  meetingSchema,
  moveMemberSchema,
  setDescriptionSchema,
  setJobdeskSchema,
  updateCareGroupSchema,
  updateMemberSchema,
} from './care-groups.schemas.js'
import { careGroupsService } from './care-groups.service.js'

const idParams = z.object({ id: idSchema })
const memberParams = z.object({ id: idSchema, memberId: idSchema })
const meetingParams = z.object({ id: idSchema, meetingId: idSchema })
const attendanceParams = z.object({ id: idSchema, meetingId: idSchema, memberId: idSchema })

export const careGroupsController = {
  async directory(_request: FastifyRequest, reply: FastifyReply) {
    const data = await careGroupsService.directory()
    return reply.send({ data })
  },

  async list(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const data = await careGroupsService.listAccessible(user)
    return reply.send({ data })
  },

  async statistics(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const data = await careGroupsService.statistics(user)
    return reply.send({ data })
  },

  async detail(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const data = await careGroupsService.detail(user, id)
    return reply.send({ data })
  },

  async create(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(createCareGroupSchema, request.body)
    const data = await careGroupsService.create(user, input)
    return reply.status(201).send({ data })
  },

  async update(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const input = parse(updateCareGroupSchema, request.body)
    const data = await careGroupsService.update(user, id, input)
    return reply.send({ data })
  },

  async setDescription(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const input = parse(setDescriptionSchema, request.body)
    const data = await careGroupsService.setDescription(user, id, input)
    return reply.send({ data })
  },

  async setJobdesk(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const input = parse(setJobdeskSchema, request.body)
    const data = await careGroupsService.setJobdesk(user, id, input)
    return reply.send({ data })
  },

  async assignLeader(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const input = parse(assignLeaderSchema, request.body)
    const data = await careGroupsService.assignLeader(user, id, input)
    return reply.send({ data })
  },

  async assignCoach(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const input = parse(assignCoachSchema, request.body)
    const data = await careGroupsService.assignCoach(user, id, input)
    return reply.send({ data })
  },

  async addMember(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const input = parse(addMemberSchema, request.body)
    const data = await careGroupsService.addMember(user, id, input)
    return reply.status(201).send({ data })
  },

  async updateMember(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id, memberId } = parse(memberParams, request.params)
    const input = parse(updateMemberSchema, request.body)
    const data = await careGroupsService.updateMember(user, id, memberId, input)
    return reply.send({ data })
  },

  async promoteMember(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id, memberId } = parse(memberParams, request.params)
    const data = await careGroupsService.promoteMember(user, id, memberId)
    return reply.send({ data })
  },

  async moveMember(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id, memberId } = parse(memberParams, request.params)
    const input = parse(moveMemberSchema, request.body)
    const data = await careGroupsService.moveMember(user, id, memberId, input)
    return reply.send({ data })
  },

  async addMeeting(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const input = parse(meetingSchema, request.body)
    const data = await careGroupsService.addMeeting(user, id, input)
    return reply.status(201).send({ data })
  },

  async updateMeeting(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id, meetingId } = parse(meetingParams, request.params)
    const input = parse(meetingSchema, request.body)
    const data = await careGroupsService.updateMeeting(user, id, meetingId, input)
    return reply.send({ data })
  },

  async updateAttendance(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id, meetingId, memberId } = parse(attendanceParams, request.params)
    const input = parse(attendanceSchema, request.body)
    const data = await careGroupsService.updateAttendance(user, id, meetingId, memberId, input)
    return reply.send({ data })
  },

  async addActivityPhoto(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const { id } = parse(idParams, request.params)
    const input = parse(activityPhotoSchema, request.body)
    const data = await careGroupsService.addActivityPhoto(user, id, input)
    return reply.status(201).send({ data })
  },
}
