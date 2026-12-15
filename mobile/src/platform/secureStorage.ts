import * as SecureStore from 'expo-secure-store'

/** Minimal async key/value surface used for small secrets (DB key, session, throttle). Injectable for tests. */
export interface SecretStore {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  remove(key: string): Promise<void>
}

const OPTIONS: SecureStore.SecureStoreOptions = {
  // Readable only while the device is unlocked, never migrated to another device or into backups.
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
}

export const secureStore: SecretStore = {
  get: (key) => SecureStore.getItemAsync(key, OPTIONS),
  set: (key, value) => SecureStore.setItemAsync(key, value, OPTIONS),
  remove: (key) => SecureStore.deleteItemAsync(key, OPTIONS),
}

export const SECRET_KEYS = {
  dbKey: 'shema.db.key.v1',
  session: 'shema.session.v1',
  throttle: 'shema.auth.throttle.v1',
} as const
