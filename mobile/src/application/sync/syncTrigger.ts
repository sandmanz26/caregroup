type SyncTrigger = () => void

let listener: SyncTrigger | null = null

export function registerSyncTrigger(fn: SyncTrigger): () => void {
  listener = fn
  return () => {
    if (listener === fn) listener = null
  }
}

export function triggerSync(): void {
  listener?.()
}
