import type { FastifyInstance } from 'fastify'
import { AppError } from '../lib/errors.js'

/**
 * Maps every error to the same envelope:
 *   { error: { code, message, details? } }
 * AppError -> its status/code; Prisma known errors -> 409/404; Fastify client errors -> passthrough;
 * anything else -> 500 with a generic message (no stack/internal detail leaks).
 */
export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      if (error.statusCode === 429 && error.details && typeof error.details === 'object') {
        const retryAfter = (error.details as { retryAfterSec?: unknown }).retryAfterSec
        if (typeof retryAfter === 'number') reply.header('Retry-After', String(retryAfter))
      }
      return reply.status(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      })
    }

    const prismaCode = (error as { code?: string }).code
    if (prismaCode === 'P2002') {
      return reply.status(409).send({
        error: { code: 'CONFLICT', message: 'Data dengan nilai unik yang sama sudah ada.' },
      })
    }
    if (prismaCode === 'P2025') {
      return reply.status(404).send({
        error: { code: 'NOT_FOUND', message: 'Data tidak ditemukan.' },
      })
    }

    const statusCode = (error as { statusCode?: number }).statusCode
    if (typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500) {
      return reply.status(statusCode).send({
        error: {
          code: (error as { code?: string }).code ?? 'BAD_REQUEST',
          message: error instanceof Error ? error.message : 'Permintaan tidak valid.',
        },
      })
    }

    request.log.error({ err: error }, 'Unhandled error')
    return reply.status(500).send({
      error: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server.' },
    })
  })

  app.setNotFoundHandler((request, reply) => {
    return reply.status(404).send({
      error: {
        code: 'NOT_FOUND',
        message: `Endpoint ${request.method} ${request.url} tidak ditemukan.`,
      },
    })
  })
}
