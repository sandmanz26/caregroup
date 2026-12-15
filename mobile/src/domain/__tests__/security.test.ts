import { constantTimeEqual } from '../credentials'
import { createSession, parseSession, sessionStatus, touchSession } from '../session'
import { EMPTY_THROTTLE, lockRemainingMs, lockoutMessage, parseThrottle, recordFailure, recordSuccess } from '../throttle'

const CFG = { maxFailures: 5, lockoutMs: 60_000 }
const POLICY = { idleTimeoutMs: 30 * 60_000, maxAgeMs: 30 * 24 * 3_600_000 }

describe('login throttle', () => {
  it('locks after the 5th consecutive failure for 60 s, then resets the counter', () => {
    let t = EMPTY_THROTTLE
    for (let i = 0; i < 4; i++) {
      t = recordFailure(t, 1000, CFG)
      expect(lockRemainingMs(t, 1000, CFG)).toBe(0)
    }
    t = recordFailure(t, 1000, CFG)
    expect(t).toEqual({ failures: 0, lockedUntil: 61_000 })
    expect(lockRemainingMs(t, 1000, CFG)).toBe(60_000)
    expect(lockRemainingMs(t, 31_000, CFG)).toBe(30_000)
    expect(lockRemainingMs(t, 61_000, CFG)).toBe(0)
  })

  it('a success clears everything', () => {
    expect(recordSuccess()).toEqual(EMPTY_THROTTLE)
  })

  it('a clock moved backwards cannot extend the lockout beyond its length', () => {
    expect(lockRemainingMs({ failures: 0, lockedUntil: 10 ** 15 }, 1000, CFG)).toBe(60_000)
  })

  it('parses persisted values defensively', () => {
    expect(parseThrottle(null)).toEqual(EMPTY_THROTTLE)
    expect(parseThrottle('not json')).toEqual(EMPTY_THROTTLE)
    expect(parseThrottle('{"failures":3,"lockedUntil":5}')).toEqual({ failures: 3, lockedUntil: 5 })
    expect(parseThrottle('{"failures":"x","lockedUntil":-4}')).toEqual(EMPTY_THROTTLE)
  })

  it('message is Indonesian and rounds up', () => {
    expect(lockoutMessage(59_100)).toBe('Terlalu banyak percobaan. Coba lagi dalam 60 detik.')
  })
})

describe('session timeout', () => {
  const s = createSession('u1', 1_000_000)

  it('is valid within the idle window', () => {
    expect(sessionStatus(s, 1_000_000 + 29 * 60_000, POLICY)).toBe('valid')
  })

  it('goes idle after 30 minutes without activity, and touching extends it', () => {
    expect(sessionStatus(s, 1_000_000 + 31 * 60_000, POLICY)).toBe('idle')
    const touched = touchSession(s, 1_000_000 + 25 * 60_000)
    expect(sessionStatus(touched, 1_000_000 + 31 * 60_000, POLICY)).toBe('valid')
  })

  it('expires after the absolute max age even if active', () => {
    const old = { ...s, lastActiveAt: s.createdAt + POLICY.maxAgeMs }
    expect(sessionStatus(old, s.createdAt + POLICY.maxAgeMs + 1000, POLICY)).toBe('expired')
  })

  it('treats a clock moved backwards as expired', () => {
    expect(sessionStatus(s, 999_000, POLICY)).toBe('expired')
  })

  it('touch never moves lastActiveAt backwards', () => {
    expect(touchSession(s, 5)).toBe(s)
  })

  it('parses stored sessions defensively', () => {
    expect(parseSession(JSON.stringify(s))).toEqual(s)
    expect(parseSession('{"userId":"","createdAt":1,"lastActiveAt":1}')).toBeNull()
    expect(parseSession('{"userId":"u","createdAt":"x","lastActiveAt":1}')).toBeNull()
    expect(parseSession('oops')).toBeNull()
    expect(parseSession(null)).toBeNull()
  })
})

describe('constantTimeEqual', () => {
  it('compares strings', () => {
    expect(constantTimeEqual('abc', 'abc')).toBe(true)
    expect(constantTimeEqual('abc', 'abd')).toBe(false)
    expect(constantTimeEqual('abc', 'ab')).toBe(false)
  })
})
