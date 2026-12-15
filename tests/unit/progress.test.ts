import { describe, expect, it } from 'vitest';
import type { MistakeRow } from '@/db/db';
import type { SavedGame } from '@/lib/play/game';
import { addDaysKey, computeStreak, dayKey, mistakesByOpening, recentDays, recordByLevel } from '@/lib/progress';

describe('streaks', () => {
  it('formats and shifts local day keys across month and year ends', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(addDaysKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDaysKey('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('counts consecutive days ending today', () => {
    expect(computeStreak(['2026-12-13', '2026-12-14', '2026-12-15'], '2026-12-15')).toEqual({ current: 3, longest: 3, activeToday: true });
  });

  it('keeps the streak alive until the end of today if yesterday was active', () => {
    const s = computeStreak(['2026-12-13', '2026-12-14'], '2026-12-15');
    expect(s.current).toBe(2);
    expect(s.activeToday).toBe(false);
  });

  it('resets after a missed day, but remembers the longest run', () => {
    const s = computeStreak(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-10', '2026-12-15'], '2026-12-15');
    expect(s.current).toBe(1);
    expect(s.longest).toBe(4);
    expect(computeStreak(['2026-12-10'], '2026-12-15').current).toBe(0);
    expect(computeStreak([], '2026-12-15')).toEqual({ current: 0, longest: 0, activeToday: false });
  });

  it('lists the last n days oldest first', () => {
    const d = recentDays(new Set(['2026-12-15', '2026-12-13']), '2026-12-15', 4);
    expect(d.map((x) => x.day)).toEqual(['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15']);
    expect(d.map((x) => x.active)).toEqual([false, true, false, true]);
  });
});

const game = (over: Partial<SavedGame>): SavedGame => ({
  pgn: '', startFen: '', result: '1-0', reason: 'checkmate', userSide: 'white', botLevel: 'bot-800', openingId: null,
  timeControl: 'none', startedAt: 0, finishedAt: 0, plies: 10, hintsUsed: 0, ...over,
});

describe('record by bot level', () => {
  it('counts wins, draws and losses from the user\'s side and ignores imports', () => {
    const rows = recordByLevel([
      game({}), // white wins as white
      game({ result: '0-1' }), // loss
      game({ result: '0-1', userSide: 'black' }), // black wins as black
      game({ result: '1/2-1/2' }),
      game({ botLevel: 'bot-400' }),
      game({ botLevel: 'imported' }),
      game({ result: '*' }),
    ]);
    const l800 = rows.find((r) => r.level === 'bot-800')!;
    expect(l800).toEqual({ level: 'bot-800', wins: 2, draws: 1, losses: 1, games: 4 });
    expect(rows.find((r) => r.level === 'bot-400')?.wins).toBe(1);
    expect(rows.some((r) => r.level === 'imported')).toBe(false);
  });
});

describe('mistakes by opening', () => {
  const m = (openingId: string, ply: number, wrong: string, correct: string): MistakeRow => ({ openingId, ply, wrong, correct, at: 0 });
  it('ranks openings and finds the single worst position', () => {
    const out = mistakesByOpening([
      m('a', 5, 'h3', 'd3'), m('a', 5, 'h3', 'd3'), m('a', 5, 'a3', 'd3'), m('a', 9, 'Qh5', 'O-O'),
      m('b', 3, 'Nc3', 'Nf3'),
    ]);
    expect(out.map((o) => o.openingId)).toEqual(['a', 'b']);
    expect(out[0]).toMatchObject({ count: 4, worstPly: 5, worstWrong: 'h3', worstCorrect: 'd3', worstCount: 3 });
    expect(mistakesByOpening([])).toEqual([]);
  });
});
