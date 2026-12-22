import { createHash, randomBytes } from 'node:crypto'
import { jwtVerify, SignJWT } from 'jose'
import { env } from '../env.js'
import { UnauthorizedError } from './errors.js'

const secret = new TextEncoder().encode(env.JWT_SECRET)

export interface AccessTokenPayload {
  userId: string
  role: string
}

/** Signs a short-lived HS256 access token. Refresh tokens are opaque random strings (see below). */
export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000)
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.userId)
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setIssuedAt(nowSec)
    .setExpirationTime(nowSec + env.ACCESS_TOKEN_TTL_SECONDS)
    .sign(secret)
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  try {
    const { payload } = await jwtVerify(token, secret, {
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      algorithms: ['HS256'],
    })
    if (typeof payload.sub !== 'string' || typeof payload.role !== 'string') {
      throw new Error('missing claims')
    }
    return { userId: payload.sub, role: payload.role }
  } catch {
    throw new UnauthorizedError('Sesi tidak valid atau sudah berakhir. Silakan masuk lagi.', 'INVALID_TOKEN')
  }
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** Opaque 384-bit refresh token + the SHA-256 hash we persist (raw token is never stored). */
export function generateRefreshToken(): { token: string; tokenHash: string } {
  const token = randomBytes(48).toString('base64url')
  return { token, tokenHash: hashRefreshToken(token) }
}

export function refreshTokenExpiry(from: Date = new Date()): Date {
  return new Date(from.getTime() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000)
}
