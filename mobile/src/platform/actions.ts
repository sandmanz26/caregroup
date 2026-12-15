import { Alert, Linking, Share } from 'react-native'
import { isOnlineNow } from './network'
import { log } from './log'

export type ActionResult = { ok: true } | { ok: false; error: string }

function fail(title: string, error: string): ActionResult {
  Alert.alert(title, error)
  return { ok: false, error }
}

/** Opens a URL the OS handles. Web links need connectivity; tel:/wa.me hand-offs are tried regardless. */
export async function openExternal(url: string): Promise<ActionResult> {
  if (/^https?:/i.test(url) && !(await isOnlineNow())) {
    return fail('Tidak bisa dibuka', 'Kamu sedang offline. Sambungkan ke internet lalu coba lagi.')
  }
  try {
    if (!(await Linking.canOpenURL(url))) {
      return fail('Tidak bisa dibuka', 'Perangkat ini tidak punya aplikasi untuk membuka tautan tersebut.')
    }
    await Linking.openURL(url)
    return { ok: true }
  } catch (e) {
    log.warn('openExternal failed', e)
    return fail('Tidak bisa dibuka', 'Tautan gagal dibuka. Coba lagi nanti.')
  }
}

/** Starts a phone call. Digits only go into the tel: URL (no spaces, dashes or injected characters). */
export async function callPhone(phone: string): Promise<ActionResult> {
  const number = phone.replace(/[^\d+]/g, '')
  if (!number) return fail('Tidak bisa menelepon', 'Nomor telepon tidak valid.')
  return openExternal(`tel:${number}`)
}

/** Opens the system share sheet; reports (rather than throws) when sharing isn't possible. */
export async function shareText(message: string): Promise<ActionResult> {
  try {
    await Share.share({ message })
    return { ok: true }
  } catch (e) {
    log.warn('share failed', e)
    return fail('Tidak bisa membagikan', 'Menu bagikan tidak tersedia saat ini. Coba lagi nanti.')
  }
}
