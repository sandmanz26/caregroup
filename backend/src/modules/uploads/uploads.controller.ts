import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { parse } from '../../lib/zod.js'
import { BadRequestError } from '../../lib/errors.js'
import {
  createUploadReadStream,
  openUploadedFile,
  runUploadMiddleware,
  uploadUrlFor,
} from './uploads.service.js'

const filenameParams = z.object({
  filename: z.string().trim().min(1).max(80),
})

export const uploadsController = {
  async create(request: FastifyRequest, reply: FastifyReply) {
    const file = await runUploadMiddleware(request, reply)
    if (!file) {
      throw new BadRequestError('File wajib diunggah pada field "file".', 'FILE_REQUIRED')
    }
    return reply.status(201).send({
      data: {
        filename: file.filename,
        url: uploadUrlFor(file.filename),
        mimeType: file.mimetype,
        size: file.size,
      },
    })
  },

  async get(request: FastifyRequest, reply: FastifyReply) {
    const { filename } = parse(filenameParams, request.params)
    const file = await openUploadedFile(filename)
    reply.header('Content-Type', file.mimeType)
    reply.header('Cache-Control', 'private, max-age=3600')
    return reply.send(createUploadReadStream(file.path))
  },
}
