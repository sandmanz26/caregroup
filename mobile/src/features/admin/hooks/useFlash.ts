import { useCallback, useEffect, useRef, useState } from 'react';

/** A boolean that turns on for a moment (e.g. the "Tersimpan." confirmation) and clears itself. */
export function useFlash(ms = 2500): [boolean, () => void] {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flash = useCallback(() => {
    setOn(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), ms);
  }, [ms]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return [on, flash];
}
