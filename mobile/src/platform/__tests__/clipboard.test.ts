import * as Clipboard from 'expo-clipboard'
import { SECRET_CLIPBOARD_TTL_MS, clearSecretClipboard, copySecret } from '../clipboard'

// (jest hoists this above the imports)
jest.mock('expo-clipboard', () => {
  let value = ''
  return {
    __esModule: true,
    setStringAsync: jest.fn(async (v: string) => { value = v; return true }),
    getStringAsync: jest.fn(async () => value),
    __set: (v: string) => { value = v },
    __get: () => value,
  }
})


const mock = Clipboard as unknown as { __set(v: string): void; __get(): string }

describe('secret clipboard', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    mock.__set('')
  })
  afterEach(async () => {
    await clearSecretClipboard()
    jest.useRealTimers()
  })

  it('copies, then wipes the clipboard after 60 s if it still holds the secret', async () => {
    expect(await copySecret('Abc12345')).toBe(true)
    expect(mock.__get()).toBe('Abc12345')
    await jest.advanceTimersByTimeAsync(SECRET_CLIPBOARD_TTL_MS - 1)
    expect(mock.__get()).toBe('Abc12345')
    await jest.advanceTimersByTimeAsync(1)
    expect(mock.__get()).toBe('')
  })

  it('leaves the clipboard alone if the user copied something else meanwhile', async () => {
    await copySecret('Abc12345')
    mock.__set('something the user copied')
    await jest.advanceTimersByTimeAsync(SECRET_CLIPBOARD_TTL_MS)
    expect(mock.__get()).toBe('something the user copied')
  })

  it('clearSecretClipboard (unmount / background) wipes immediately and cancels the timer', async () => {
    await copySecret('Abc12345')
    await clearSecretClipboard()
    expect(mock.__get()).toBe('')
    mock.__set('later copy')
    await jest.advanceTimersByTimeAsync(SECRET_CLIPBOARD_TTL_MS)
    expect(mock.__get()).toBe('later copy')
  })

  it('a second copy replaces the first schedule', async () => {
    await copySecret('first-secret1')
    await jest.advanceTimersByTimeAsync(30_000)
    await copySecret('second-secret2')
    await jest.advanceTimersByTimeAsync(30_000)
    expect(mock.__get()).toBe('second-secret2')
    await jest.advanceTimersByTimeAsync(30_000)
    expect(mock.__get()).toBe('')
  })

  it('does nothing when nothing was copied', async () => {
    mock.__set('user text')
    await clearSecretClipboard()
    expect(mock.__get()).toBe('user text')
  })
})
