import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { addIncrement, describeOutcome, getTimeControl, outcomeOf, tickClocks, timeoutOutcome } from '@/lib/play/game';

const play = (sans: string[], fen?: string) => {
  const c = new Chess(fen);
  for (const s of sans) c.move(s);
  return c;
};

describe('game outcomes', () => {
  it('detects checkmate for either side', () => {
    expect(outcomeOf(play(['f3', 'e5', 'g4', 'Qh4#']))).toEqual({ result: '0-1', reason: 'checkmate' });
    expect(outcomeOf(play(['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#']))).toEqual({ result: '1-0', reason: 'checkmate' });
  });

  it('detects stalemate, insufficient material, repetition and the fifty-move rule', () => {
    expect(outcomeOf(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'))?.reason).toBe('stalemate');
    expect(outcomeOf(new Chess('8/8/8/4k3/8/3K4/8/8 w - - 0 1'))?.reason).toBe('insufficient');
    const rep = play(['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']);
    expect(outcomeOf(rep)?.reason).toBe('repetition');
    expect(outcomeOf(new Chess('8/8/8/4k3/8/3K4/8/4R3 w - - 100 80'))?.reason).toBe('fifty-move');
  });

  it('returns null while the game continues', () => {
    expect(outcomeOf(new Chess())).toBeNull();
  });

  it('describes the result from the user\'s point of view', () => {
    expect(describeOutcome({ result: '1-0', reason: 'checkmate' }, 'white')).toEqual({ headline: 'You won by checkmate', won: true });
    expect(describeOutcome({ result: '1-0', reason: 'timeout' }, 'black')).toEqual({ headline: 'You lost on time', won: false });
    expect(describeOutcome({ result: '1/2-1/2', reason: 'agreement' }, 'white').won).toBeNull();
  });
});

describe('clocks', () => {
  it('has the requested time controls', () => {
    expect(getTimeControl('5+3')).toMatchObject({ baseMs: 300_000, incrementMs: 3000 });
    expect(getTimeControl('3+2')).toMatchObject({ baseMs: 180_000, incrementMs: 2000 });
    expect(getTimeControl('10+0')).toMatchObject({ baseMs: 600_000, incrementMs: 0 });
    expect(getTimeControl('none').baseMs).toBeNull();
    expect(getTimeControl('bogus').id).toBe('none');
  });

  it('ticks the side to move and flags at zero', () => {
    const r = tickClocks({ white: 1000, black: 5000 }, 'white', 400);
    expect(r.clocks).toEqual({ white: 600, black: 5000 });
    expect(r.flagged).toBeNull();
    const f = tickClocks(r.clocks, 'white', 700);
    expect(f.clocks.white).toBe(0);
    expect(f.flagged).toBe('white');
  });

  it('adds the increment', () => {
    expect(addIncrement({ white: 1000, black: 2000 }, 'black', 3000)).toEqual({ white: 1000, black: 5000 });
  });

  it('a flag loses unless the opponent cannot mate', () => {
    expect(timeoutOutcome(new Chess(), 'white')).toEqual({ result: '0-1', reason: 'timeout' });
    expect(timeoutOutcome(new Chess('8/8/8/4k3/8/3K4/8/8 w - - 0 1'), 'white').result).toBe('1/2-1/2');
    expect(timeoutOutcome(new Chess('8/8/8/4k3/8/3K4/8/4B3 w - - 0 1'), 'black').result).toBe('1/2-1/2');
    expect(timeoutOutcome(new Chess('8/8/8/4k3/8/3K4/8/4R3 w - - 0 1'), 'black').result).toBe('1-0');
  });
});
