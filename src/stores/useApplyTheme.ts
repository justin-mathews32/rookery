import { useEffect, useState } from 'react';
import { applyTheme } from '@/lib/applyTheme';
import { resolveMode, type Mode } from '@/lib/look';
import { useSettings } from './settingsStore';

const query = () => (typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null);

/** The mode actually shown (system preferences resolved). */
export function useResolvedMode(): Mode {
  const pref = useSettings((s) => s.mode);
  const [systemDark, setSystemDark] = useState(() => query()?.matches ?? true);
  useEffect(() => {
    const q = query();
    if (!q) return;
    const on = () => setSystemDark(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return resolveMode(pref, systemDark);
}

/** Keeps <html data-look data-mode> in step with the settings. Mount once, near the root. */
export function useApplyTheme(): void {
  const look = useSettings((s) => s.look);
  const mode = useResolvedMode();
  useEffect(() => applyTheme(look, mode), [look, mode]);
}
