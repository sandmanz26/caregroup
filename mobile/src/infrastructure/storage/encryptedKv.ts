import { openStorage, type KeyValueStore, type StorageMode } from '@/platform/storage'

let opened: Promise<{ store: KeyValueStore; mode: StorageMode }> | null = null

/** Single shared encrypted SQLCipher store (falls back to memory-only when unavailable). */
export function getEncryptedStore(): Promise<{ store: KeyValueStore; mode: StorageMode }> {
  if (!opened) opened = openStorage()
  return opened
}
