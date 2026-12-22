/**
 * Application-level errors. Services throw these; the global error handler maps them to a
 * consistent JSON error envelope: `{ error: { code, message, details? } }`.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = new.target.name
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, code = 'BAD_REQUEST', details?: unknown) {
    super(400, code, message, details)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Kamu harus masuk terlebih dahulu.', code = 'UNAUTHORIZED', details?: unknown) {
    super(401, code, message, details)
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Kamu tidak punya akses untuk tindakan ini.', code = 'FORBIDDEN', details?: unknown) {
    super(403, code, message, details)
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Data tidak ditemukan.', code = 'NOT_FOUND', details?: unknown) {
    super(404, code, message, details)
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Data bertentangan dengan data yang sudah ada.', code = 'CONFLICT', details?: unknown) {
    super(409, code, message, details)
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = 'Terlalu banyak percobaan. Coba lagi nanti.', code = 'TOO_MANY_REQUESTS', details?: unknown) {
    super(429, code, message, details)
  }
}
