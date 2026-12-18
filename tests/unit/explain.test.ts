import { describe, expect, it } from 'vitest';
import { explainMove, materialSwing, popularityText, scoreText, uciToSan } from '@/lib/explore/explain';
import { classifyMove } from '@/lib/review/classify';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('materialSwing', () => {
  it('counts material lost in the engine line, in whole exchanges only', () => {
    // White moves the king away and Black's pawn takes b2: White is a pawn down.
    expect(materialSwing('4k3/8/8/8/8/2p5/1P6/4K3 w - - 0 1', 'e1d1', ['c3b2'])).toEqual({ swing: -1, reply: 'cxb2' });
  });
  it('an even trade is no swing, and an unreadable line is none either', () => {
    expect(materialSwing(START, 'e2e4', ['d7d5', 'e4d5', 'd8d5']).swing).toBe(0);
    expect(materialSwing(START, 'e2e4', ['zzzz']).swing).toBe(0);
    expect(materialSwing(START, 'e2e4', []).swing).toBe(0);
  });
});

describe('popularityText', () => {
  it('uses only the numbers it is given', () => {
    expect(popularityText({ kind: 'listed', share: 0.52, games: 520, rank: 1, total: 1000 }, 'Club (1000–1399)')).toBe(
      'How common it is: played in 52% of games (520 of the 1,000 games where one of the listed moves was played) at Club (1000–1399). It is the most popular move.',
    );
    expect(popularityText({ kind: 'listed', share: 0.001, games: 1, rank: 7, total: 1000 }, 'Club')).toContain('under 1%');
    expect(popularityText({ kind: 'not-listed', total: 5 }, 'Club')).toContain('not among the 12 most played');
    expect(popularityText({ kind: 'unavailable' }, 'Club')).toContain('unavailable');
    expect(popularityText({ kind: 'loading' }, 'Club')).toContain('still looking');
  });
});

describe('explainMove', () => {
  it('explains a blunder with the winning chance lost, the move the engine prefers, and how common it is', () => {
    const before = 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2';
    const analysis = classifyMove({
      ply: 3,
      mover: 'white',
      fenBefore: before,
      playedUci: 'g2g4',
      before: [
        { score: { kind: 'cp', value: 20 }, pv: ['b1c3', 'g8f6'] },
        { score: { kind: 'cp', value: 10 }, pv: ['e2e4', 'b8c6'] },
      ],
      after: { score: { kind: 'mate', value: -1 }, pv: ['d8h4'] },
      isBook: false,
      opponentPrevDrop: null,
    });
    expect(analysis.classification).toBe('blunder');
    const e = explainMove({
      fenBefore: before,
      san: 'g4',
      uci: 'g2g4',
      analysis,
      before: [],
      after: { score: { kind: 'mate', value: -1 }, pv: ['d8h4'] },
      popularity: { kind: 'not-listed', total: 100 },
      bandLabel: 'Club',
    });
    expect(e.label).toBe('Blunder');
    expect(e.givesUp.join(' ')).toMatch(/winning chance drops by about \d+ points/);
    expect(e.preferred).toMatch(/^Stockfish prefers Nc3/);
    expect(e.popularity).toContain('rare');
    expect(e.win.after).toBe(0);
    expect(e.aims.length).toBeGreaterThan(0);
  });
});

describe('helpers', () => {
  it('formats scores and converts UCI to SAN', () => {
    expect(scoreText({ kind: 'cp', value: 30 })).toBe('+0.3');
    expect(scoreText({ kind: 'cp', value: -120 })).toBe('-1.2');
    expect(scoreText({ kind: 'mate', value: 3 })).toBe('M3');
    expect(scoreText({ kind: 'mate', value: -2 })).toBe('-M2');
    expect(uciToSan(START, 'g1f3')).toBe('Nf3');
    expect(uciToSan(START, 'g1g5')).toBeNull();
  });
});
