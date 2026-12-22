import type { FastifyReply, FastifyRequest } from 'fastify'
import { requireAuthUser } from '../../plugins/auth.js'
import { parse } from '../../lib/zod.js'
import {
  changePasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
} from './auth.schemas.js'
import { authService, type RequestMeta } from './auth.service.js'

function requestMeta(request: FastifyRequest): RequestMeta {
  const userAgent = request.headers['user-agent']
  return { ipAddress: request.ip, userAgent: typeof userAgent === 'string' ? userAgent.slice(0, 255) : null }
}

export const authController = {
  async register(request: FastifyRequest, reply: FastifyReply) {
    const input = parse(registerSchema, request.body)
    const result = await authService.register(input)
    return reply.status(201).send({ data: result })
  },

  async login(request: FastifyRequest, reply: FastifyReply) {
    const input = parse(loginSchema, request.body)
    const result = await authService.login(input, requestMeta(request))
    return reply.send({ data: result })
  },

  async refresh(request: FastifyRequest, reply: FastifyReply) {
    const input = parse(refreshSchema, request.body)
    const result = await authService.refresh(input, requestMeta(request))
    return reply.send({ data: result })
  },

  async logout(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(logoutSchema, request.body ?? {})
    const result = await authService.logout(user.id, input)
    return reply.send({ data: result })
  },

  async me(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const result = await authService.me(user.id)
    return reply.send({ data: result })
  },

  async changePassword(request: FastifyRequest, reply: FastifyReply) {
    const user = requireAuthUser(request)
    const input = parse(changePasswordSchema, request.body)
    const result = await authService.changePassword(user.id, input)
    return reply.send({ data: result })
  },
}
