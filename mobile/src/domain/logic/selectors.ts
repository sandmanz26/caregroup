import { toPublicAccount } from '../credentials'
import { demoStoredUsers } from '../data/seed'
import type { Account, CareGroup, DomainState, StoredAccount, User } from '../types'

/** Demo + registered accounts with in-app overrides applied, INCLUDING password hashes. Store-internal only. */
export function selectStoredUsers(state: DomainState): StoredAccount[] {
  return [...demoStoredUsers, ...state.registeredUsers].map((u) => ({ ...u, ...(state.userOverrides[u.id] ?? {}) }))
}

/** Demo + registered accounts with in-app overrides (name, Care Group) applied; no credentials. */
export function selectAllUsers(state: DomainState): Account[] {
  return selectStoredUsers(state).map(toPublicAccount)
}

export function selectAuthUser(state: DomainState): Account | null {
  if (!state.authUserId) return null
  return selectAllUsers(state).find((u) => u.id === state.authUserId) ?? null
}

/** The signed-in user without credentials. */
export function toUser(account: Account): User {
  return {
    id: account.id,
    name: account.name,
    initials: account.initials,
    phone: account.phone,
    role: account.role,
    journeyStageId: account.journeyStageId,
    careGroupId: account.careGroupId,
    memberId: account.memberId,
  }
}

export function selectUser(state: DomainState): User | null {
  const a = selectAuthUser(state)
  return a ? toUser(a) : null
}

export function selectMyCareGroup(state: Pick<DomainState, 'careGroups'>, user: User | null): CareGroup | null {
  if (!user) return null
  return state.careGroups.find((g) => g.id === user.careGroupId) ?? null
}

export function selectMyCoachedGroups(state: Pick<DomainState, 'careGroups'>, user: User | null): CareGroup[] {
  return user?.role === 'coach' ? state.careGroups.filter((g) => g.coachId === user.id) : []
}

/** Initials from the first two words of a name. */
export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
}
