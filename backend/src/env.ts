import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL wajib diisi'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET minimal 32 karakter'),
  JWT_ISSUER: z.string().default('shema-api'),
  JWT_AUDIENCE: z.string().default('shema-app'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(15 * 60),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),

  LOGIN_MAX_FAILURES: z.coerce.number().int().positive().default(5),
  LOGIN_LOCKOUT_SECONDS: z.coerce.number().int().positive().default(60),

  // Fixed business date override (YYYY-MM-DD) for demo/seed parity; empty = real server date.
  APP_TODAY: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'APP_TODAY harus berformat YYYY-MM-DD')
    .or(z.literal(''))
    .default(''),
  APP_TIMEZONE: z.string().default('Asia/Jakarta'),

  CORS_ORIGIN: z.string().default('*'),

  // Local file uploads (multer); relative paths resolve from the backend working directory.
  UPLOAD_DIR: z.string().min(1).default('uploads'),
  UPLOAD_MAX_FILE_SIZE_MB: z.coerce.number().int().positive().default(5),
})

export type Env = z.infer<typeof envSchema>

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    const lines = parsed.error.issues.map((issue) => `  - ${issue.path.join('.') || '(env)'}: ${issue.message}`)
    throw new Error(`Konfigurasi environment tidak valid:\n${lines.join('\n')}`)
  }
  return parsed.data
}

export const env: Env = loadEnv()
