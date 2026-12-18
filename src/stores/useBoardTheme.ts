import { useMemo } from 'react';
import { resolveBoardTheme, type BoardTheme } from '@/lib/themes';
import { useSettings } from './settingsStore';

/** The board colors in use: the chosen board theme, or the one the current look suggests. */
export function useBoardTheme(): BoardTheme {
  const id = useSettings((s) => s.boardTheme);
  const look = useSettings((s) => s.look);
  return useMemo(() => resolveBoardTheme(id, look), [id, look]);
}
