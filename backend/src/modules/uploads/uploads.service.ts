import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import type { FastifyReply, FastifyRequest } from 'fastify'
import multer from 'multer'
import type { Request, Response } from 'express'
import { env } from '../../env.js'
import { AppError, BadRequestError, NotFoundError } from '../../lib/errors.js'

/** Absolute folder used by multer disk storage (gitignored via backend/.gitignore). */
export const UPLOAD_DIR = path.resolve(env.UPLOAD_DIR)

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/heic': '.heic',
  'image/heif': '.heif',
}

const EXTENSION_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
}

/** Only files created by this service (UUID + known image extension) can be read back. */
export const UPLOAD_FILENAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|jpeg|png|webp|gif|heic|heif)$/i

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    mkdir(UPLOAD_DIR, { recursive: true }, (error) => {
      cb(error, UPLOAD_DIR)
    })
  },
  filename(_req, file, cb) {
    const extension = MIME_EXTENSIONS[file.mimetype] ?? '.jpg'
    cb(null, `${randomUUID()}${extension}`)
  },
})

const uploadSingle = multer({
  storage,
  limits: {
    fileSize: env.UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024,
    files: 1,
    fields: 10,
  },
  fileFilter(_req, file, cb) {
    if (!MIME_EXTENSIONS[file.mimetype]) {
      cb(new AppError(400, 'INVALID_FILE_TYPE', 'Tipe file tidak didukung. Gunakan JPG, PNG, WEBP, GIF, atau HEIC.'))
      return
    }
    cb(null, true)
  },
}).single('file')

/**
 * Runs multer against the raw Node request stream. Fastify's own JSON body parser is bypassed
 * for `multipart/form-data` by the uploads route plugin; multer (Express middleware) only needs
 * the raw IncomingMessage/ServerResponse, so this adapter keeps the rest of the app on Fastify.
 */
export function runUploadMiddleware(request: FastifyRequest, reply: FastifyReply): Promise<Express.Multer.File | undefined> {
  return new Promise((resolve, reject) => {
    uploadSingle(request.raw as unknown as Request, reply.raw as unknown as Response, (error: unknown) => {
      if (error) {
        if (error instanceof AppError) {
          reject(error)
          return
        }
        if (error instanceof Error && error.name === 'MulterError') {
          const code = (error as Error & { code?: string }).code
          if (code === 'LIMIT_FILE_SIZE') {
            reject(new AppError(413, 'FILE_TOO_LARGE', `Ukuran file maksimal ${env.UPLOAD_MAX_FILE_SIZE_MB} MB.`))
            return
          }
          reject(new BadRequestError('Upload file tidak valid.', 'UPLOAD_ERROR'))
          return
        }
        reject(new BadRequestError('Upload file tidak valid.', 'UPLOAD_ERROR'))
        return
      }
      resolve((request.raw as unknown as Request).file)
    })
  })
}

export function uploadUrlFor(filename: string): string {
  return `/api/v1/uploads/${filename}`
}

export async function openUploadedFile(filename: string): Promise<{ path: string; mimeType: string }> {
  if (!UPLOAD_FILENAME_PATTERN.test(filename)) {
    throw new NotFoundError('File tidak ditemukan.', 'UPLOAD_NOT_FOUND')
  }
  const filePath = path.join(UPLOAD_DIR, filename)
  try {
    const info = await stat(filePath)
    if (!info.isFile()) throw new Error('not a file')
  } catch {
    throw new NotFoundError('File tidak ditemukan.', 'UPLOAD_NOT_FOUND')
  }
  const extension = path.extname(filename).toLowerCase()
  return { path: filePath, mimeType: EXTENSION_MIME[extension] ?? 'application/octet-stream' }
}

export function createUploadReadStream(filePath: string) {
  return createReadStream(filePath)
}
