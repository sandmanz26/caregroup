import { SECRET_KEYS } from '../secureStorage'
import { SessionManager } from '../session'
import { memorySecrets } from './helpers'

const POLICY = { idleTimeoutMs: 30 * 60_000, maxAgeMs: 30 * 24 * 3_600_000 }

describe('SessionManager', () => {
  it('stores the record in the secret store and resumes it within the idle window', async () => {
    const secrets = memorySecrets()
    const a = new SessionManager(secrets, POLICY, 0)
    await a.start('u1', 1_000)
    expect(JSON.parse(secrets.data.get(SECRET_KEYS.session)!)).toEqual({ userId: 'u1', createdAt: 1_000, lastActiveAt: 1_000 })

    const b = new SessionManager(secrets, POLICY, 0)
    const r = await b.resume(1_000 + 10 * 60_000)
    expect(r.status).toBe('valid')
    expect(r.session?.userId).toBe('u1')
  })

  it('requires login again after 30 minutes in the background, and deletes the record', async () => {
    const secrets = memorySecrets()
    const m = new SessionManager(secrets, POLICY, 0)
    await m.start('u1', 0)
    await m.touch(5 * 60_000, { force: true }) // went to background here
    expect(m.check(5 * 60_000 + 29 * 60_000)).toBe('valid')
    expect(m.check(5 * 60_000 + 31 * 60_000)).toBe('idle')

    const cold = new SessionManager(secrets, POLICY, 0)
    expect(await cold.resume(5 * 60_000 + 31 * 60_000)).toEqual({ session: null, status: 'idle' })
    expect(secrets.data.has(SECRET_KEYS.session)).toBe(false)
  })

  it('throttles foreground heartbeats', async () => {
    const secrets = memorySecrets()
    const set = jest.spyOn(secrets, 'set')
    const m = new SessionManager(secrets, POLICY, 60_000)
    await m.start('u1', 0)
    await m.touch(10_000)
    await m.touch(20_000)
    expect(set).toHaveBeenCalledTimes(1)
    await m.touch(61_000)
    expect(set).toHaveBeenCalledTimes(2)
  })

  it('clear removes the record and the in-memory copy (logout)', async () => {
    const secrets = memorySecrets()
    const m = new SessionManager(secrets, POLICY, 0)
    await m.start('u1', 0)
    await m.clear()
    expect(secrets.data.size).toBe(0)
    expect(m.current).toBeNull()
    expect(m.check(1)).toBe('none')
  })
})
