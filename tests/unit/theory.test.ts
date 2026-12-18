import { describe, expect, it } from 'vitest';
import { theoryStatus } from '@/lib/explore/theory';

const italian = { eco: 'C50', name: 'Italian Game', epd: 'x', uci: 'e2e4 e7e5 g1f3 b8c6 f1c4', ply: 5, pgn: '' } as never;

describe('theoryStatus', () => {
  it('knows the start, an exactly named position, and one past the names', () => {
    expect(theoryStatus(null, null, 0).kind).toBe('start');
    expect(theoryStatus(italian, italian, 5)).toMatchObject({ kind: 'named', name: 'Italian Game', eco: 'C50' });
    const after = theoryStatus(null, italian, 9);
    expect(after.kind).toBe('beyond');
    expect(after.lastNamed).toEqual({ name: 'Italian Game', eco: 'C50', pliesAgo: 4 });
  });
  it('has no last named opening when no prefix is named', () => {
    expect(theoryStatus(null, null, 3).lastNamed).toBeNull();
  });
});
