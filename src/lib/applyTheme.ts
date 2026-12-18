import type { LookId, Mode } from './look';

/** Puts the look and mode on <html> (the CSS tokens react to them) and tints the browser's address bar. */
export function applyTheme(look: LookId, mode: Mode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.look = look;
  root.dataset.mode = mode;
  const bg = getComputedStyle(root).getPropertyValue('--color-bg').trim();
  if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}
