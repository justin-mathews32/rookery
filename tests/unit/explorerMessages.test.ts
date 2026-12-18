import { describe, expect, it } from 'vitest';
import { unavailableMessage } from '@/lib/explorer/messages';
import { clearLichessToken, getLichessToken, setLichessToken } from '@/lib/explorer/token';

describe('unavailableMessage', () => {
  it('says why there are no numbers, and says nothing for a success or a cancelled lookup', () => {
    expect(unavailableMessage({ status: 'no-token' })).toMatch(/Settings/);
    expect(unavailableMessage({ status: 'unauthorized' })).toMatch(/did not accept/);
    expect(unavailableMessage({ status: 'rate-limited', retryAt: 10_000 }, 4_000)).toMatch(/about 6 seconds/);
    expect(unavailableMessage({ status: 'rate-limited', retryAt: 4_100 }, 4_000)).toMatch(/about 1 second\./);
    expect(unavailableMessage({ status: 'offline', message: 'Failed to fetch' })).toMatch(/Failed to fetch/);
    expect(unavailableMessage({ status: 'error', message: 'HTTP 500' })).toBe('HTTP 500');
    expect(unavailableMessage({ status: 'cancelled' })).toBe('');
  });
});

describe('Lichess token storage', () => {
  it('stores a plausible token, trims it, rejects junk, and can be cleared', () => {
    const store = new Map<string, string>();
    const g = globalThis as unknown as { localStorage: Storage };
    const original = g.localStorage;
    g.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    } as unknown as Storage;
    try {
      expect(getLichessToken()).toBeNull();
      expect(setLichessToken('short')).toBe(false);
      expect(setLichessToken('has a space inside')).toBe(false);
      expect(getLichessToken()).toBeNull();
      expect(setLichessToken('  lip_exampleexample  ')).toBe(true);
      expect(getLichessToken()).toBe('lip_exampleexample');
      clearLichessToken();
      expect(getLichessToken()).toBeNull();
    } finally {
      g.localStorage = original;
    }
  });
});
