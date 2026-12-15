import { createInitialState } from '@/store/initialState'
import { execute, makeEnv, type Action } from '@/store/reducer'
import { SECRET_KEYS } from '../secureStorage'
import { LOGIN_ERROR, attemptLogin, lockoutRemainingSec, resetAuthMemory } from '../auth'
import { hashPassword } from '../credentials'
import { memorySecrets } from './helpers'

const CFG = { maxFailures: 5, lockoutMs: 60_000 }
const state = createInitialState()

function deps(secrets = memorySecrets(), now = () => 1_000_000, demoMode = true) {
  return { secrets, now, throttle: CFG, demoMode }
}

beforeEach(() => resetAuthMemory())

describe('attemptLogin', () => {
  it('accepts the right password with any phone format', async () => {
    for (const phone of ['0812-1111-2222', '081211112222', '+62 812 1111 2222', '6281211112222']) {
      expect(await attemptLogin(state, phone, 'demo123', deps())).toEqual({ ok: true, userId: 'u_jemaat' })
    }
  })

  it('gives the same message for an unknown number and a wrong password', async () => {
    const wrongPass = await attemptLogin(state, '0812-1111-2222', 'nope', deps())
    const noUser = await attemptLogin(state, '0899-0000-0000', 'nope', deps())
    const junk = await attemptLogin(state, 'abc', 'nope', deps())
    expect(wrongPass).toEqual({ ok: false, error: LOGIN_ERROR })
    expect(noUser).toEqual(wrongPass)
    expect(junk).toEqual(wrongPass)
  })

  it('locks for 60 s after 5 failures, with an Indonesian message, even for the right password', async () => {
    const d = deps()
    for (let i = 0; i < 4; i++) expect(await attemptLogin(state, '0812-1111-2222', 'bad', d)).toEqual({ ok: false, error: LOGIN_ERROR })
    const fifth = await attemptLogin(state, '0812-1111-2222', 'bad', d)
    expect(fifth).toEqual({ ok: false, error: 'Terlalu banyak percobaan. Coba lagi dalam 60 detik.', retryAfterSec: 60 })
    const during = await attemptLogin(state, '0812-1111-2222', 'demo123', { ...d, now: () => 1_030_000 })
    expect(during).toMatchObject({ ok: false, retryAfterSec: 30 })
    expect(await lockoutRemainingSec({ ...d, now: () => 1_030_000 })).toBe(30)
    // after the lockout it works again
    expect(await attemptLogin(state, '0812-1111-2222', 'demo123', { ...d, now: () => 1_061_000 })).toMatchObject({ ok: true })
  })

  it('the lockout survives an app restart (persisted in SecureStore, not just memory)', async () => {
    const secrets = memorySecrets()
    const d = deps(secrets)
    for (let i = 0; i < 5; i++) await attemptLogin(state, '0812-1111-2222', 'bad', d)
    expect(secrets.data.has(SECRET_KEYS.throttle)).toBe(true)
    resetAuthMemory() // simulate a fresh process
    const after = await attemptLogin(state, '0812-1111-2222', 'demo123', deps(secrets, () => 1_010_000))
    expect(after).toMatchObject({ ok: false, retryAfterSec: 50 })
  })

  it('a success clears the failure count', async () => {
    const secrets = memorySecrets()
    const d = deps(secrets)
    for (let i = 0; i < 4; i++) await attemptLogin(state, '0812-1111-2222', 'bad', d)
    expect(await attemptLogin(state, '0812-1111-2222', 'demo123', d)).toMatchObject({ ok: true })
    expect(secrets.data.has(SECRET_KEYS.throttle)).toBe(false)
    for (let i = 0; i < 4; i++) expect(await attemptLogin(state, '0812-1111-2222', 'bad', d)).toEqual({ ok: false, error: LOGIN_ERROR })
  })

  it('refuses bundled demo accounts when demo mode is off, but real accounts still work', async () => {
    expect(await attemptLogin(state, '0812-1111-2222', 'demo123', deps(memorySecrets(), () => 1, false))).toEqual({ ok: false, error: LOGIN_ERROR })
    const password = 'Gereja2026'
    const env = makeEnv({ password, credential: await hashPassword(password) })
    const action = {
      type: 'createUser',
      args: [{ name: 'Nina Sari', phone: '0813-9000-1111', role: 'jemaat', careGroupId: 'cg1' }],
      env,
    } as unknown as Action
    const created = execute(state, action).state
    expect(await attemptLogin(created, '+62 813 9000 1111', password, deps(memorySecrets(), () => 1, false))).toMatchObject({ ok: true })
  })
})
