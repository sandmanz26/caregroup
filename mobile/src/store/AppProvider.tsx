// State management choice: React context + useReducer (no extra dependency). The reducer is a pure
// function over `DomainState`; every business command lives in `handlers` as a pure function
// `(state, env, ...args) => { state, result }`. That keeps return values available synchronously to
// screens, while the reducer stays deterministic: everything impure (clock, random ids) arrives
// through `env`, created at the dispatch site and stored in the action.
//
// Everything asynchronous and security-relevant lives HERE (not in the reducer): opening the
// encrypted database, password hashing and verification, login throttling, the SecureStore session
// + idle timeout, the persisted sync outbox. See ../../SECURITY.md.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { AppState as RNAppState } from 'react-native'
import {
  selectAllUsers,
  selectAuthUser,
  selectMyCareGroup,
  selectMyCoachedGroups,
  toUser,
} from '@/domain/logic/selectors'
import { demoStoredUsers } from '@/domain/data/seed'
import { validateNewPassword } from '@/domain/validation'
import type { Account, CareGroup, DomainState, Result, User } from '@/domain/types'
import { attemptLogin, findStoredUser, type LoginOutcome } from '@/platform/auth'
import { DEMO_MODE, SECURITY, SYNC } from '@/platform/config'
import { hashPassword, verifyPassword } from '@/platform/credentials'
import { log } from '@/platform/log'
import { isOnlineNow, subscribeOnline } from '@/platform/network'
import { generatePassword } from '@/platform/random'
import { SessionManager } from '@/platform/session'
import {
  KV_KEYS,
  migrateLegacyAsyncStorage,
  openStorage,
  type KeyValueStore,
  type StorageMode,
} from '@/platform/storage'
import {
  LOCAL_ONLY_ACTIONS,
  appendOutbox,
  createSyncService,
  flushOutbox,
  makeOutboxEntry,
  parseOutbox,
  type OutboxEntry,
  type SyncService,
} from '@/platform/sync'
import { createInitialState } from './initialState'
import { deserialize, serialize, upgradeSerialized } from './persistence'
import {
  execute,
  makeEnv,
  reduce,
  type Action,
  type ArgsOf,
  type CreateUserInput,
  type CreateUserOk,
  type Env,
  type HandlerName,
  type PromoteOk,
  type ResultOf,
} from './reducer'

const SAVE_DEBOUNCE_MS = 400
const FLUSH_DEBOUNCE_MS = 500

/** Commands the provider wraps (async hashing / verification) instead of exposing the raw handler. */
type WrappedHandler = 'signIn' | 'setCredential' | 'createUser' | 'approvePendingRegistration' | 'promoteMember'

export type LoginResult = { ok: true } | { ok: false; error: string; retryAfterSec?: number }

export interface AsyncAuthActions {
  /** Phone (any common format) + password. Throttled; the error never says whether the number exists. */
  login: (phone: string, password: string) => Promise<LoginResult>
  /** Present ONLY when demo mode is on: signs in a bundled demo account without typing a password. */
  loginDemo?: (userId: string) => Promise<boolean>
  changePassword: (current: string, next: string) => Promise<Result>
  /** Returns the one-time plaintext password to show once; only its hash is stored. */
  createUser: (input: CreateUserInput) => Promise<Result<CreateUserOk>>
  approvePendingRegistration: (pendingId: string, careGroupId: string | null) => Promise<Result<CreateUserOk>>
  promoteMember: (groupId: string, memberId: string) => Promise<Result<PromoteOk>>
}

/** Every command as a callable. Same names as the web AppContext; the credential-related ones are async. */
export type AppActions = { [K in Exclude<HandlerName, WrappedHandler>]: (...args: ArgsOf<K>) => ResultOf<K> } & AsyncAuthActions

export interface AppContextValue extends DomainState, AppActions {
  /** False until persisted data has been loaded from the encrypted store. */
  hydrated: boolean
  /** 'encrypted' normally; 'memory' when encrypted storage is unavailable (nothing is written to disk). */
  storageMode: StorageMode
  /** The signed-in account (no credentials); null when signed out. */
  authUser: Account | null
  /** The signed-in user without credentials; null when signed out. */
  user: User | null
  allUsers: Account[]
  myCareGroup: CareGroup | null
  myCoachedGroups: CareGroup[]
  /** Changes made on this device that the sync service has not acknowledged yet. */
  pendingSyncCount: number
  /** Why the last session ended on its own ('idle' = timed out); shown once on the login screen. */
  logoutReason: 'idle' | null
  demoMode: boolean
  /** Wipes everything back to the seed data. Demo mode only (no-op otherwise). */
  resetDemoData: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

interface Store {
  state: DomainState
  hydrated: boolean
}

type StoreAction = Action | { type: '@hydrated' }

function storeReducer(store: Store, action: StoreAction): Store {
  if (action.type === '@hydrated') return { ...store, hydrated: true }
  if (action.type === '@hydrate' && store.hydrated) return store // never clobber live state
  return { ...store, state: reduce(store.state, action) }
}

function isFailure(result: unknown): boolean {
  return typeof result === 'object' && result !== null && (result as { ok?: unknown }).ok === false
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [store, dispatch] = useReducer(storeReducer, undefined, (): Store => ({ state: createInitialState(), hydrated: false }))
  const [storageMode, setStorageMode] = useState<StorageMode>('encrypted')
  const [pendingSyncCount, setPendingSyncCount] = useState(0)
  const [logoutReason, setLogoutReason] = useState<'idle' | null>(null)

  // Latest state, updated eagerly so a command can return its result synchronously — and two commands
  // fired in the same tick still see each other's effects.
  const latest = useRef<DomainState>(store.state)
  const hydratedRef = useRef(false)
  const kv = useRef<KeyValueStore | null>(null)
  const [session] = useState(() => new SessionManager())
  const [syncService] = useState<SyncService>(() => createSyncService())
  const outbox = useRef<OutboxEntry[]>([])
  const flushing = useRef(false)
  const loggingIn = useRef(false)

  const dirtyState = useRef(false)
  const dirtyOutbox = useRef(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ---- persistence (encrypted key/value store; debounced, flushed when backgrounded) ----

  const flush = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = null
    const db = kv.current
    if (!db || !hydratedRef.current) return
    if (dirtyState.current) {
      dirtyState.current = false
      db.set(KV_KEYS.state, serialize(latest.current)).catch((e) => log.warn('state write failed', e))
    }
    if (dirtyOutbox.current) {
      dirtyOutbox.current = false
      db.set(KV_KEYS.outbox, JSON.stringify(outbox.current)).catch((e) => log.warn('outbox write failed', e))
    }
  }, [])

  const schedulePersist = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(flush, SAVE_DEBOUNCE_MS)
  }, [flush])

  // ---- sync outbox ----

  const syncOutbox = useCallback(async () => {
    if (flushing.current || !hydratedRef.current || outbox.current.length === 0) return
    if (!(await isOnlineNow())) return
    flushing.current = true
    try {
      const snapshot = outbox.current
      const ids = new Set(snapshot.map((e) => e.id))
      const result = await flushOutbox(snapshot, syncService)
      if (result.acked > 0) {
        const newer = outbox.current.filter((e) => !ids.has(e.id)) // appended while the push was in flight
        outbox.current = [...result.remaining, ...newer]
        dirtyOutbox.current = true
        setPendingSyncCount(outbox.current.length)
        schedulePersist()
      }
    } finally {
      flushing.current = false
    }
  }, [syncService, schedulePersist])

  const scheduleSync = useCallback(() => {
    if (flushTimer.current) clearTimeout(flushTimer.current)
    flushTimer.current = setTimeout(() => void syncOutbox(), FLUSH_DEBOUNCE_MS)
  }, [syncOutbox])

  // ---- commands ----

  const run = useCallback(<K extends HandlerName>(type: K, args: ArgsOf<K>, envOverrides: Partial<Env> = {}): ResultOf<K> => {
    const env = makeEnv(envOverrides)
    const action = { type, args, env } as unknown as Action
    const before = latest.current
    const outcome = execute(before, action)
    latest.current = outcome.state
    dispatch(action)

    if (outcome.state !== before && !LOCAL_ONLY_ACTIONS.has(type) && !isFailure(outcome.result)) {
      outbox.current = appendOutbox(
        outbox.current,
        makeOutboxEntry(type, args, env.now, env.nonce),
        SYNC.OUTBOX_MAX_ENTRIES,
      )
      dirtyOutbox.current = true
      setPendingSyncCount(outbox.current.length)
      schedulePersist()
      scheduleSync()
    }
    void session.touch(env.now)
    return outcome.result as ResultOf<K>
  }, [schedulePersist, scheduleSync, session])

  const endSession = useCallback(
    (reason: 'idle' | null) => {
      // Order matters: clear the SecureStore record first so a crash can't resurrect the session.
      void session.clear()
      const action: Action = { type: 'logout', args: [] as never, env: makeEnv() }
      latest.current = execute(latest.current, action).state
      dispatch(action)
      setLogoutReason(reason)
    },
    [session],
  )

  // ---- hydrate: encrypted store -> state, one-time AsyncStorage migration, session resume ----

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      let saved: DomainState | null = null
      let storedOutbox: OutboxEntry[] = []
      let fresh = true
      let reason: 'idle' | null = null
      try {
        const opened = await openStorage()
        kv.current = opened.store
        fresh = opened.fresh
        if (!cancelled) setStorageMode(opened.mode)

        // Old builds kept everything (plaintext passwords included) in AsyncStorage 'shema:v1'.
        if (opened.mode === 'encrypted') {
          await migrateLegacyAsyncStorage(opened.store, AsyncStorage, (json) => upgradeSerialized(json, hashPassword)).catch((e) =>
            log.warn('legacy migration failed', e),
          )
        }
        saved = deserialize(await opened.store.get(KV_KEYS.state))
        storedOutbox = parseOutbox(await opened.store.get(KV_KEYS.outbox))
      } catch (e) {
        log.error('hydrate failed', e)
      }
      if (cancelled) return

      const state = saved ?? createInitialState()
      // A keychain that outlived the database (reinstall) must not keep a session alive.
      const resumed = fresh || !saved ? { session: null, status: 'none' as const } : await session.resume(Date.now())
      if (fresh || !saved) await session.clear()
      let userId = resumed.session?.userId ?? null
      if (userId) {
        const account = findStoredUser(state, userId)
        const isDemo = demoStoredUsers.some((d) => d.id === userId)
        if (!account || (isDemo && !DEMO_MODE)) {
          await session.clear()
          userId = null
        }
      } else if (resumed.status === 'idle' || resumed.status === 'expired') {
        reason = 'idle'
      }
      if (cancelled) return

      const hydrated: DomainState = { ...state, authUserId: userId }
      latest.current = hydrated
      outbox.current = storedOutbox
      setPendingSyncCount(storedOutbox.length)
      setLogoutReason(reason)
      dispatch({ type: '@hydrate', state: hydrated })
      hydratedRef.current = true
      dispatch({ type: '@hydrated' })
      void syncOutbox()
    })()
    return () => {
      cancelled = true
    }
  }, [session, syncOutbox])

  useEffect(() => {
    if (!store.hydrated) return
    dirtyState.current = true
    schedulePersist()
  }, [store.state, store.hydrated, schedulePersist])

  // ---- lifecycle: flush on background, idle timeout on return, heartbeat while active ----

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (next) => {
      const now = Date.now()
      if (next !== 'active') {
        flush()
        void session.touch(now, { force: true })
        return
      }
      if (latest.current.authUserId && (session.check(now) === 'idle' || session.check(now) === 'expired')) {
        endSession('idle')
      }
    })
    const heartbeat = setInterval(() => {
      if (RNAppState.currentState === 'active' && latest.current.authUserId) void session.touch(Date.now())
    }, SECURITY.SESSION_TOUCH_INTERVAL_MS)
    return () => {
      sub.remove()
      clearInterval(heartbeat)
      flush()
    }
  }, [flush, session, endSession])

  // Flush the outbox as soon as connectivity returns.
  useEffect(() => subscribeOnline((online) => { if (online) void syncOutbox() }), [syncOutbox])

  // ---- public actions ----

  const actions = useMemo(() => {
    const entries = {} as Record<string, unknown>
    const names: Exclude<HandlerName, WrappedHandler | 'logout'>[] = [
      'registerUser', 'rejectPendingRegistration',
      'checkInPelayanan', 'markSaatTeduhDone', 'toggleRenunganLike', 'addRenunganComment', 'setGrowthDate',
      'addOtherTraining', 'removeOtherTraining', 'addInvitation', 'addPrayer', 'prayFor', 'submitServiceApplication',
      'toggleApplicationReviewed', 'toggleAttendance', 'setAttendanceNote', 'addMemberToGroup', 'moveMember',
      'addEvent', 'addMeetingToGroup', 'updateMeeting', 'setCgDescription', 'addCareGroup',
      'setCareGroupLeader', 'setCareGroupCoach', 'updateProfile', 'setFontScale',
      'requestMemberTransfer', 'resolveTransferRequest', 'setPengurusJobdesk', 'addMateri',
    ]
    for (const name of names) entries[name] = (...args: unknown[]) => run(name, args as never)

    // Logout wipes the SecureStore session and the in-memory sign-in, then flushes pending writes.
    entries.logout = () => {
      endSession(null)
      flush()
    }

    const startSession = async (userId: string) => {
      await session.start(userId, Date.now())
      run('signIn', [userId])
      setLogoutReason(null)
    }

    entries.login = async (phone: string, password: string): Promise<LoginResult> => {
      if (loggingIn.current) return { ok: false, error: 'Sedang memproses…' }
      loggingIn.current = true
      try {
        const outcome: LoginOutcome = await attemptLogin(latest.current, phone, password)
        if (!outcome.ok) return outcome
        await startSession(outcome.userId)
        return { ok: true }
      } finally {
        loggingIn.current = false
      }
    }

    if (DEMO_MODE) {
      entries.loginDemo = async (userId: string): Promise<boolean> => {
        if (!demoStoredUsers.some((d) => d.id === userId)) return false
        await startSession(userId)
        return true
      }
    }

    entries.changePassword = async (current: string, next: string): Promise<Result> => {
      const id = latest.current.authUserId
      const account = id ? findStoredUser(latest.current, id) : undefined
      if (!account) return { ok: false, error: 'Belum masuk.' }
      if (!(await verifyPassword(current, account.credential))) return { ok: false, error: 'Kata sandi saat ini salah.' }
      const policy = validateNewPassword(next)
      if (!policy.ok) return policy
      if (next === current) return { ok: false, error: 'Kata sandi baru harus berbeda dari yang lama.' }
      const credential = await hashPassword(next)
      return run('setCredential', [account.id, credential])
    }

    // Commands that create a login: the password is generated here, hashed, and only the hash is
    // dispatched. The plaintext travels back in the result for a one-time display and nowhere else.
    const withNewPassword = async <K extends 'createUser' | 'approvePendingRegistration' | 'promoteMember'>(
      type: K,
      args: ArgsOf<K>,
    ): Promise<ResultOf<K>> => {
      const password = generatePassword()
      const credential = await hashPassword(password)
      return run(type, args, { password, credential })
    }
    entries.createUser = (input: never) => withNewPassword('createUser', [input] as never)
    entries.approvePendingRegistration = (id: string, cg: string | null) => withNewPassword('approvePendingRegistration', [id, cg] as never)
    entries.promoteMember = (g: string, m: string) => withNewPassword('promoteMember', [g, m] as never)
    return entries as unknown as AppActions
  }, [run, endSession, flush, session])

  const resetDemoData = useCallback(() => {
    if (!DEMO_MODE) return
    const action: Action = { type: '@reset' }
    latest.current = execute(latest.current, action).state
    outbox.current = []
    dirtyOutbox.current = true
    setPendingSyncCount(0)
    dispatch(action)
  }, [])

  const state = store.state
  const value = useMemo<AppContextValue>(() => {
    const user = selectAuthUser(state)
    const publicUser = user ? toUser(user) : null
    return {
      ...state,
      ...actions,
      hydrated: store.hydrated,
      storageMode,
      authUser: user,
      user: publicUser,
      allUsers: selectAllUsers(state),
      myCareGroup: selectMyCareGroup(state, publicUser),
      myCoachedGroups: selectMyCoachedGroups(state, publicUser),
      pendingSyncCount,
      logoutReason,
      demoMode: DEMO_MODE,
      resetDemoData,
    }
  }, [state, actions, store.hydrated, storageMode, pendingSyncCount, logoutReason, resetDemoData])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

// Re-exported for screens that want to show the lockout countdown.
export { lockoutRemainingSec } from '@/platform/auth'
