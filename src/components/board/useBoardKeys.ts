import { useEffect } from 'react';

/** Arrow keys step through moves, Home/End jump, F flips the board. Ignored while typing. */
export function useBoardKeys(actions: { back: () => void; forward: () => void; start: () => void; end: () => void; flip: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key) {
        case 'ArrowLeft': actions.back(); break;
        case 'ArrowRight': actions.forward(); break;
        case 'ArrowUp': case 'Home': actions.start(); break;
        case 'ArrowDown': case 'End': actions.end(); break;
        case 'f': case 'F': actions.flip(); break;
        default: return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [actions]);
}
