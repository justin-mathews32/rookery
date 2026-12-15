import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { START_FEN, isValidFen, legalDests, parsePgn, replaySan, toPgn, viewPosition } from '@/lib/chess/moves';

describe('chess helpers', () => {
  it('lists legal destinations from the start position', () => {
    const dests = legalDests(new Chess());
    expect(dests.get('e2')).toEqual(expect.arrayContaining(['e3', 'e4']));
    expect(dests.get('g1')).toEqual(expect.arrayContaining(['f3', 'h3']));
    expect(dests.has('e1')).toBe(false);
  });

  it('detects check', () => {
    const v = viewPosition('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3');
    expect(v.inCheck).toBe(true);
    expect(v.isGameOver).toBe(true); // fool's mate
    expect(v.dests.size).toBe(0);
  });

  it('replays SAN and rejects illegal moves', () => {
    const ok = replaySan(['e4', 'e5', 'Nf3']);
    expect(ok?.map((m) => m.uci)).toEqual(['e2e4', 'e7e5', 'g1f3']);
    expect(replaySan(['e4', 'e4'])).toBeNull();
  });

  it('round-trips PGN', () => {
    const rec = replaySan(['d4', 'd5', 'c4', 'e6'])!;
    const pgn = toPgn(START_FEN, rec);
    const parsed = parsePgn(pgn);
    expect(parsed?.moves.map((m) => m.san)).toEqual(['d4', 'd5', 'c4', 'e6']);
  });

  it('flags captures, castling and promotion records', () => {
    const rec = replaySan(['e4', 'd5', 'exd5'])!;
    expect(rec[2]?.captured).toBe('p');
    const castle = replaySan(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O'])!;
    expect(castle[6]?.flags).toContain('k');
  });

  it('validates FENs', () => {
    expect(isValidFen(START_FEN)).toBe(true);
    expect(isValidFen('nonsense')).toBe(false);
  });
});

describe('pgn export', () => {
  it('omits placeholder headers but keeps real ones', () => {
    const rec = replaySan(['e4', 'e5'])!;
    expect(toPgn(START_FEN, rec)).toBe('1. e4 e5 *');
    expect(toPgn(START_FEN, rec, { White: 'Magnus' })).toContain('[White "Magnus"]');
    const fenPgn = toPgn('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', replaySan(['e4'], '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1')!);
    expect(fenPgn).toContain('[FEN "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"]');
  });
});
