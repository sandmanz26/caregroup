import type { AuthTokens, AuthenticatedUser } from '@/domain/entities/auth'

export interface StoredAuthSession {
  user: AuthenticatedUser
  tokens: AuthTokens
  createdAt: number
  lastActiveAt: number
}

/** Application port for encrypted session persistence (implemented in infrastructure). */
export interface AuthSessionStore {
  load(): Promise<StoredAuthSession | null>
  save(user: AuthenticatedUser, tokens: AuthTokens, now?: number): Promise<StoredAuthSession>
  updateUser(user: AuthenticatedUser): Promise<void>
  updateTokens(tokens: AuthTokens, user?: AuthenticatedUser): Promise<void>
  touch(now?: number, options?: { force?: boolean }): Promise<void>
  clear(): Promise<void>
  isExpired(session: Pick<StoredAuthSession, 'createdAt' | 'lastActiveAt'>, now?: number): boolean
}
