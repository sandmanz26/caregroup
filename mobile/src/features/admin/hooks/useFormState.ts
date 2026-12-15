import { useCallback, useRef, useState } from 'react';

/** Flat string-field form state with a per-field setter factory and a reset to the initial values. */
export function useFormState<T extends Record<string, string>>(initial: T) {
  const initialRef = useRef(initial);
  const [values, setValues] = useState<T>(initial);
  const set = useCallback(
    <K extends keyof T>(key: K) => (value: string) => setValues((v) => ({ ...v, [key]: value })),
    [],
  );
  const reset = useCallback(() => setValues(initialRef.current), []);
  return { values, set, reset };
}
