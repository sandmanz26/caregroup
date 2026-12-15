/**
 * Clipboard for one-time secrets (temporary passwords). The system clipboard is readable by other
 * apps and clipboard managers, so a copied secret is wiped after `SECRET_CLIPBOARD_TTL_MS` — but only
 * if the clipboard still holds exactly that value (never clobber something the user copied since).
 */
import * as Clipboard from 'expo-clipboard'
import { log } from './log'

export const SECRET_CLIPBOARD_TTL_MS = 60_000

let pending: { value: string; timer: ReturnType<typeof setTimeout> } | null = null

/** Clears the clipboard now if (and only if) it still contains the secret we copied. */
export async function clearSecretClipboard(): Promise<void> {
  if (!pending) return
  const { value, timer } = pending
  pending = null
  clearTimeout(timer)
  try {
    if ((await Clipboard.getStringAsync()) === value) await Clipboard.setStringAsync('')
  } catch (e) {
    log.warn('clipboard clear failed', e)
  }
}

/** Copies a secret and schedules its removal. Returns false if the OS refused. */
export async function copySecret(value: string, ttlMs: number = SECRET_CLIPBOARD_TTL_MS): Promise<boolean> {
  await clearSecretClipboard() // a previous secret must not outlive its own timer
  try {
    await Clipboard.setStringAsync(value)
  } catch (e) {
    log.warn('clipboard copy failed', e)
    return false
  }
  pending = { value, timer: setTimeout(() => void clearSecretClipboard(), ttlMs) }
  return true
}
