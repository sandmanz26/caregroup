import { createContext, useContext, type ReactNode } from 'react';

/** User font-size preference (Pengaturan → Ukuran Font). Applied on top of the OS text size. */
const FontScaleContext = createContext(1);

export function FontScaleProvider({ value, children }: { value: number; children: ReactNode }) {
  return <FontScaleContext.Provider value={value}>{children}</FontScaleContext.Provider>;
}

export function useFontScale(): number {
  return useContext(FontScaleContext);
}
