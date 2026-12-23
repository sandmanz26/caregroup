import { create } from 'zustand'
import { getEncryptedStore } from '@/infrastructure/storage/encryptedKv'

const FONT_SCALE_KEY = 'ui.fontScale.v1'
const FONT_SCALES = new Set([0.9, 1, 1.15, 1.3])

interface UiState {
  fontScale: number
  fontHydrated: boolean
  hydrateFontScale: () => Promise<void>
  setFontScale: (value: number) => Promise<void>
}

export const useUiStore = create<UiState>((set) => ({
  fontScale: 1,
  fontHydrated: false,
  hydrateFontScale: async () => {
    try {
      const { store } = await getEncryptedStore()
      const raw = await store.get(FONT_SCALE_KEY)
      const parsed = raw ? Number(raw) : 1
      set({ fontScale: FONT_SCALES.has(parsed) ? parsed : 1, fontHydrated: true })
    } catch {
      set({ fontScale: 1, fontHydrated: true })
    }
  },
  setFontScale: async (value) => {
    set({ fontScale: value })
    try {
      const { store } = await getEncryptedStore()
      await store.set(FONT_SCALE_KEY, String(value))
    } catch {
      // UI preference is best-effort; keep the in-memory value.
    }
  },
}))
