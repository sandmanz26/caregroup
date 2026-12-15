import type { Prayer } from '../types'

/** Label shown for the author of a prayer request. Anonymous requests never reveal a name. */
export function prayerAuthor(p: Pick<Prayer, 'name' | 'isAnonymous'>): string {
  return p.isAnonymous ? 'Anonim' : p.name || 'Anonim'
}
