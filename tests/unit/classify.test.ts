import { describe, expect, it } from 'vitest';
import {
  CLASSIFICATION_ORDER, classifyMove, countClassifications, isSacrifice, materialFor, type EngineLine, type MoveInput,
} from '@/lib/review/classify';
import { winPercent } from '@/lib/review/winProbability';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const line = (cp: number, uci: string, ...rest: string[]): EngineLine => ({ score: { kind: 'cp', value: cp }, pv: [uci, ...rest] });

function input(over: Partial<MoveInput> = {}): MoveInput {
  return {
    ply: 1, mover: 'white', fenBefore: START, playedUci: 'e2e4',
    before: [line(100, 'e2e4'), line(90, 'd2d4')],
    after: line(100, 'e7e5'),
    isBook: false, opponentPrevDrop: null,
    ...over,
  };
}

describe('win-probability grading thresholds', () => {
  it('Best: the engine\'s top move', () => {
    expect(classifyMove(input()).classification).toBe('best');
  });

  it('grades by the drop against the best move: Excellent < 2, Good < 5, Inaccuracy 5-10, Mistake 10-20, Blunder > 20', () => {
    const grade = (afterCp: number) =>
      classifyMove(input({ playedUci: 'a2a3', before: [line(100, 'e2e4')], after: line(afterCp, 'e7e5') }));
    expect(grade(90).classification).toBe('excellent'); // ~0.9 drop
    expect(grade(55).classification).toBe('good'); // ~4 drop
    expect(grade(0).classification).toBe('inaccuracy'); // ~9.1
    expect(grade(-60).classification).toBe('mistake'); // ~13.5
    expect(grade(-250).classification).toBe('blunder'); // ~30
    const m = grade(0);
    expect(m.drop).toBeCloseTo(winPercent(100) - winPercent(0), 5);
  });

  it('measures the drop from the mover\'s side: Black\'s view is the mirror image', () => {
    const black = classifyMove(
      input({ mover: 'black', ply: 2, playedUci: 'a7a6', before: [line(-100, 'e7e5')], after: line(250, 'e2e4') }),
    );
    expect(black.classification).toBe('blunder');
    expect(black.winBest).toBeCloseTo(winPercent(100), 5); // -100 for White = +100 for Black
  });

  it('a move that is not best but whose line was searched is compared at the same depth', () => {
    const m = classifyMove(input({ playedUci: 'd2d4', before: [line(100, 'e2e4'), line(95, 'd2d4')], after: line(-500, 'x') }));
    expect(m.classification).toBe('excellent'); // uses the 95 from the before-lines, not the later eval
  });

  it('never rates a move better than the engine\'s best', () => {
    const m = classifyMove(input({ playedUci: 'a2a3', before: [line(100, 'e2e4')], after: line(400, 'e7e5') }));
    expect(m.drop).toBe(0);
    expect(m.winPlayed).toBeLessThanOrEqual(m.winBest);
  });
});

describe('Book, Great, Brilliant, Miss', () => {
  it('Book: the position is in the opening catalog', () => {
    expect(classifyMove(input({ isBook: true, playedUci: 'a2a3', before: [line(100, 'e2e4')], after: line(-300, 'x') })).classification).toBe('book');
  });

  it('Great: the only move that holds, when the second-best is much worse', () => {
    const only = classifyMove(input({ before: [line(300, 'e2e4'), line(-200, 'd2d4')] }));
    expect(only.classification).toBe('great');
    const many = classifyMove(input({ before: [line(300, 'e2e4'), line(280, 'd2d4')] }));
    expect(many.classification).toBe('best');
  });

  it('detects a real piece sacrifice and ignores an ordinary move or an equal trade', () => {
    // Fried Liver position (White to move): Nxf7 gives a knight for a pawn.
    const fl = 'r1bqkb1r/ppp2ppp/2n5/3np1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 6';
    expect(isSacrifice(fl, 'g5f7', ['e8f7'])).toBe(true);
    expect(isSacrifice(START, 'e2e4', ['e7e5'])).toBe(false);
    expect(isSacrifice('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4d5', [])).toBe(false); // wins a pawn
    expect(materialFor(START, 'w')).toBe(39);
  });

  it('Brilliant: a sound sacrifice that is best, when you were not already winning and are not losing after', () => {
    const fl = 'r1bqkb1r/ppp2ppp/2n5/3np1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 6';
    const base = { fenBefore: fl, playedUci: 'g5f7', ply: 11, after: line(130, 'e8f7') } as const;
    expect(classifyMove(input({ ...base, before: [line(140, 'g5f7', 'e8f7'), line(100, 'c4d5')] })).classification).toBe('brilliant');
    // already winning: no brilliancy prize
    expect(classifyMove(input({ ...base, before: [line(900, 'g5f7'), line(700, 'c4d5')] })).classification).not.toBe('brilliant');
    // sacrifice that leaves you losing is not brilliant
    expect(classifyMove(input({ ...base, before: [line(-400, 'g5f7'), line(-450, 'c4d5')], after: line(-400, 'x') })).classification).not.toBe('brilliant');
    // not the best move: no brilliancy
    expect(classifyMove(input({ ...base, before: [line(300, 'c4d5'), line(-300, 'g5f7')], after: line(-300, 'x') })).classification).toBe('blunder');
  });

  it('Miss: the opponent slipped and this move did not punish it', () => {
    const missed = classifyMove(
      input({ playedUci: 'a2a3', before: [line(400, 'e2e4')], after: line(150, 'x'), opponentPrevDrop: 15 }),
    );
    expect(missed.classification).toBe('miss');
    const sameWithoutSlip = classifyMove(input({ playedUci: 'a2a3', before: [line(400, 'e2e4')], after: line(150, 'x'), opponentPrevDrop: 2 }));
    expect(sameWithoutSlip.classification).toBe('mistake');
    // a real blunder stays a blunder
    expect(classifyMove(input({ playedUci: 'a2a3', before: [line(400, 'e2e4')], after: line(-400, 'x'), opponentPrevDrop: 20 })).classification).toBe('blunder');
    // if you were never winning, nothing was missed
    expect(classifyMove(input({ playedUci: 'a2a3', before: [line(20, 'e2e4')], after: line(-60, 'x'), opponentPrevDrop: 20 })).classification).not.toBe('miss');
  });

  it('delivering checkmate is the best move, and a forced draw scores as even', () => {
    expect(classifyMove(input({ playedUci: 'h5f7', terminal: 'mate', before: [line(9990, 'h5f7')], after: null })).classification).toBe('best');
    const draw = classifyMove(input({ terminal: 'draw', before: [line(0, 'e2e4')], after: null }));
    expect(draw.winPlayed).toBe(50);
  });
});

describe('counting', () => {
  it('counts classifications per player', () => {
    const mk = (ply: number, c: MoveInput extends never ? never : ReturnType<typeof classifyMove>['classification']) => ({
      ply, classification: c, winBest: 50, winPlayed: 50, drop: 0, bestUci: null, whiteWinAfter: 50, sacrifice: false,
    });
    const moves = [mk(1, 'best'), mk(2, 'blunder'), mk(3, 'best'), mk(4, 'good'), mk(5, 'great')];
    const w = countClassifications(moves, 'white');
    const b = countClassifications(moves, 'black');
    expect(w.best).toBe(2);
    expect(w.great).toBe(1);
    expect(b.blunder).toBe(1);
    expect(b.good).toBe(1);
    expect(Object.keys(w)).toEqual([...CLASSIFICATION_ORDER]);
  });
});
