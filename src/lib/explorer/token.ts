// The user's own Lichess token lives in this browser only (localStorage). It is never part of the saved
// settings, never sent anywhere except to the explorer, and never written into the project.
const KEY = 'rookery.lichessToken';

export function getLichessToken(): string | null {
  try {
    const t = localStorage.getItem(KEY)?.trim();
    return t ? t : null;
  } catch {
    return null;
  }
}

/** Returns false (and stores nothing) when the text does not look like a token. */
export function setLichessToken(raw: string): boolean {
  const t = raw.trim();
  if (t.length < 8 || /\s/.test(t)) return false;
  try {
    localStorage.setItem(KEY, t);
    return true;
  } catch {
    return false;
  }
}

export function clearLichessToken(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}
