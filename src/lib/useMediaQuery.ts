import { useEffect, useState } from 'react';

/** True while the media query matches (updates live). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => (typeof matchMedia === 'function' ? matchMedia(query).matches : true));
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const q = matchMedia(query);
    const on = () => setMatches(q.matches);
    on();
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/** Matches the layout breakpoint used by the Tailwind `desk:` variant. */
export const useIsDesktop = (): boolean => useMediaQuery('(min-width: 900px)');
