import { describe, expect, it } from 'vitest';
import { BOT_LEVELS, botAcceptsDraw, getBotLevel, selectBotMove, thinkTimeMs, toCandidates, type Candidate } from '@/engine/bots';
import type { PvLine } from '@/engine/types';
import { seededRng } from '@/lib/repertoire/tree';

const line = (uci: string, kind: 'cp' | 'mate', value: number, multipv = 1): PvLine => ({ multipv, depth: 5, score: { kind, value }, pv: [uci] });

const CANDS: Candidate[] = [
  { uci: 'a', cp: 0 }, { uci: 'b', cp: -30 }, { uci: 'c', cp: -80 }, { uci: 'd', cp: -150 }, { uci: 'e', cp: -300 }, { uci: 'f', cp: -700 },
];

function bestRate(levelId: string, n = 4000): number {
  const level = getBotLevel(levelId);
  const rng = seededRng(99);
  let best = 0;
  for (let i = 0; i < n; i++) if (selectBotMove(CANDS, level, rng) === 'a') best++;
  return best / n;
}

describe('bot candidates', () => {
  it('converts White-POV scores to the mover\'s point of view', () => {
    const lines = [line('e7e5', 'cp', 30, 1), line('c7c5', 'cp', 80, 2)];
    expect(toCandidates(lines, 'w').map((c) => c.cp)).toEqual([80, 30]);
    // Black to move: +80 for White is -80 for Black, so the first line is better for Black
    expect(toCandidates(lines, 'b').map((c) => [c.uci, c.cp])).toEqual([['e7e5', -30], ['c7c5', -80]]);
  });

  it('maps mate scores to huge values, shorter mates better', () => {
    const c = toCandidates([line('a1a2', 'mate', 3), line('b1b2', 'mate', 1), line('c1c2', 'mate', -2)], 'w');
    expect(c[0]!.uci).toBe('b1b2');
    expect(c[0]!.cp).toBeGreaterThan(9000);
    expect(c[c.length - 1]!.cp).toBeLessThan(-9000);
  });
});

describe('bot move selection', () => {
  it('is deterministic for a given rng seed', () => {
    const level = getBotLevel('bot-800');
    const a = Array.from({ length: 20 }, ((r) => () => selectBotMove(CANDS, level, r))(seededRng(5)));
    const b = Array.from({ length: 20 }, ((r) => () => selectBotMove(CANDS, level, r))(seededRng(5)));
    expect(a).toEqual(b);
  });

  it('plays the best move at the strongest levels', () => {
    for (const id of ['bot-2200', 'bot-max']) expect(bestRate(id, 200)).toBe(1);
  });

  it('weaker levels choose the best move less often, in order', () => {
    const rates = ['bot-400', 'bot-600', 'bot-800', 'bot-1000', 'bot-1200', 'bot-1500', 'bot-1800'].map((id) => bestRate(id));
    for (let i = 1; i < rates.length; i++) expect(rates[i]!, `level ${i}`).toBeGreaterThan(rates[i - 1]!);
    expect(rates[0]!).toBeLessThan(0.4);
    expect(rates[rates.length - 1]!).toBeGreaterThan(0.8);
  });

  it('never picks a move worse than the level\'s cap', () => {
    for (const level of BOT_LEVELS) {
      const rng = seededRng(7);
      for (let i = 0; i < 2000; i++) {
        const uci = selectBotMove(CANDS, level, rng)!;
        const cand = CANDS.find((c) => c.uci === uci)!;
        if (level.multiPv > 1) expect(0 - cand.cp).toBeLessThanOrEqual(level.maxCpLoss);
      }
    }
  });

  it('always plays a forced mate, even at the weakest level', () => {
    const cands: Candidate[] = [{ uci: 'mate', cp: 9990 }, { uci: 'other', cp: 100 }];
    const rng = seededRng(1);
    for (let i = 0; i < 200; i++) expect(selectBotMove(cands, getBotLevel('bot-400'), rng)).toBe('mate');
  });

  it('handles empty and single candidate lists', () => {
    expect(selectBotMove([], getBotLevel('bot-400'), () => 0)).toBeNull();
    expect(selectBotMove([{ uci: 'x', cp: 0 }], getBotLevel('bot-400'), () => 0.9)).toBe('x');
  });
});

describe('bot levels, time and draws', () => {
  it('has the nine named levels in increasing strength', () => {
    expect(BOT_LEVELS.map((l) => l.approxElo)).toEqual([400, 600, 800, 1000, 1200, 1500, 1800, 2200, 3000]);
    // deeper search at every step up
    for (let i = 1; i < BOT_LEVELS.length; i++) expect(BOT_LEVELS[i]!.depth).toBeGreaterThanOrEqual(BOT_LEVELS[i - 1]!.depth);
  });

  it('scales thinking time with the clock', () => {
    const l = getBotLevel('bot-1800');
    expect(thinkTimeMs(l, null)).toBe(l.movetimeMs);
    expect(thinkTimeMs(l, 600_000)).toBe(l.movetimeMs);
    expect(thinkTimeMs(l, 2_000)).toBe(50);
    expect(thinkTimeMs(l, 100)).toBe(30);
  });

  it('accepts draws when worse, declines when better', () => {
    const l = getBotLevel('bot-1500');
    expect(botAcceptsDraw(-200, 10, l)).toBe(true);
    expect(botAcceptsDraw(150, 90, l)).toBe(false);
    expect(botAcceptsDraw(0, 20, l)).toBe(false);
    expect(botAcceptsDraw(0, 80, l)).toBe(true);
  });
});
