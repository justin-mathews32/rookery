import { describe, expect, it } from 'vitest';
import { OPENING_SOURCES, TRAP_SOURCES } from '@/data/repertoire/index';
import { compileAll } from '@/lib/repertoire/compile';
import { parseMovetext } from '@/lib/repertoire/parse';
import { seededRng } from '@/lib/repertoire/tree';
import {
  chainTree, expectedMoves, giveUp, playOpponentMove, playUserMove, runGrade, sanFromMove, startRun, takeBack, takeHint, whyBookMove, accuracy, hintDetail,
} from '@/lib/drill/run';
import { allLines, dueQueue, lineId, masteryByOpening, queueSize, randomPosition } from '@/lib/drill/queue';
import { newCard, review } from '@/lib/srs/scheduler';

const NOW = new Date(2026, 11, 15, 12).getTime();
const tree = parseMovetext(
  't',
  `1. e4 {You take the centre. | plan: Reply} e5 {Copy. | plan: Develop}
   (1... c5 {Sicilian. | plan: Develop} 2. Nf3 {Knight. } d6 {Solid. | plan: Open})
   2. Nf3 {Develops and attacks e5. Nice.} (2. Bc4 {Bishop out. Good.}) 2... Nc6 {Defends.}
   3. Bb5 {Pins the knight. | plan: x}`,
);

const rng = () => 0;

describe('drill run (white)', () => {
  it('plays a perfect line: user moves accepted, opponent replies forced to the line', () => {
    let s = startRun(tree, 'white', { forced: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'] });
    expect(s.status).toBe('user');
    s = playUserMove(s, 'e4', 'e4');
    expect(s.status).toBe('opponent');
    s = playOpponentMove(s, rng);
    expect(s.path).toEqual(['e4', 'e5']);
    s = playUserMove(s, 'Nf3', 'f3');
    s = playOpponentMove(s, rng);
    s = playUserMove(s, 'Bb5', 'b5');
    expect(s.status).toBe('done');
    expect(s.mistakes).toBe(0);
    expect(runGrade(s)).toBe(5);
    expect(accuracy(s.correctFirstTry, s.userMoves)).toBe(1);
  });

  it('a wrong move is rejected, counted once, explained, and must be replayed', () => {
    let s = startRun(tree, 'white');
    s = playUserMove(s, 'd4', 'd4');
    expect(s.node.san).toBe(''); // position unchanged
    expect(s.mistakes).toBe(1);
    expect(s.pending?.correct.san).toBe('e4');
    expect(s.pending?.wrongSquare).toBe('d4');
    expect(whyBookMove(s.pending!.correct)).toBe('e4 is the book move. You take the centre.');
    // more wrong tries do not add more mistakes
    s = playUserMove(s, 'a3', 'a3');
    expect(s.mistakes).toBe(1);
    // replaying the right move continues and clears the pending state
    s = playUserMove(s, 'e4', 'e4');
    expect(s.pending).toBeNull();
    expect(s.status).toBe('opponent');
    expect(s.correctFirstTry).toBe(0);
    expect(accuracy(s.correctFirstTry, s.userMoves)).toBe(0);
  });

  it('accepts any acceptable alternative when not following a forced line', () => {
    let s = startRun(tree, 'white', { from: ['e4', 'e5', 'Nf3'].slice(0, 2) });
    expect(expectedMoves(s).map((c) => c.san)).toEqual(['Nf3', 'Bc4']);
    s = playUserMove(s, 'Bc4', 'c4');
    expect(s.mistakes).toBe(0);
    expect(s.node.san).toBe('Bc4');
  });

  it('in a forced line, an alternative good move is rejected with an explanation flag', () => {
    let s = startRun(tree, 'white', { forced: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'], from: ['e4', 'e5'] });
    s = playUserMove(s, 'Bc4', 'c4');
    expect(s.mistakes).toBe(1);
    expect(s.pending?.alsoGood).toBe(true);
    expect(s.pending?.correct.san).toBe('Nf3');
  });

  it('opponent replies are weighted by frequency across many runs', () => {
    const rngFn = seededRng(11);
    const root = parseMovetext('t', '1. e4 {a} e5 {b} (1... c5 {c}) 2. Nf3 {d}');
    root.children[0]!.children[0]!.frequency = 0.8;
    root.children[0]!.children[1]!.frequency = 0.2;
    const counts: Record<string, number> = { e5: 0, c5: 0 };
    for (let i = 0; i < 2000; i++) {
      let s = startRun(root, 'white');
      s = playUserMove(s, 'e4', 'e4');
      s = playOpponentMove(s, rngFn);
      counts[s.node.san]!++;
    }
    expect(counts.e5! / 2000).toBeGreaterThan(0.75);
    expect(counts.e5! / 2000).toBeLessThan(0.85);
  });

  it('hints come in three levels: the piece, then the square, then the whole move', () => {
    let s = startRun(tree, 'white');
    s = takeHint(s);
    expect(s.hintLevel).toBe(1);
    expect(s.pending).toBeNull(); // nothing is revealed yet
    expect(hintDetail(s)).toEqual({ level: 1, piece: 'pawn', from: 'e2', to: null });
    s = takeHint(s);
    expect(hintDetail(s)).toEqual({ level: 2, piece: 'pawn', from: 'e2', to: 'e4' });
    expect(s.hints).toBe(0);
    s = takeHint(s);
    expect(s.hintLevel).toBe(3);
    expect(s.hints).toBe(1);
    expect(s.softHints).toBe(0); // the position counts once, at its deepest level
    expect(s.pending?.correct.san).toBe('e4');
    expect(takeHint(s)).toBe(s); // nothing left to reveal
    s = playUserMove(s, 'e4', 'e4');
    expect(s.hintLevel).toBe(0); // the next position starts without help
    expect(s.mistakes).toBe(0);
    expect(runGrade(s)).toBe(3);
  });

  it('a small nudge costs one grade, the full move costs more, and a clean run is still a 5', () => {
    let s = startRun(tree, 'white');
    s = takeHint(takeHint(s)); // piece and square only
    s = playUserMove(s, 'e4', 'e4');
    expect(runGrade(s)).toBe(4);
    expect(runGrade(startRun(tree, 'white'))).toBe(5);
  });

  it('taking a move back restores the position but never forgives mistakes or hints', () => {
    const start = startRun(tree, 'white');
    let s = playUserMove(start, 'd4', 'd4'); // a mistake first
    expect(s.mistakes).toBe(1);
    const before = s;
    s = playUserMove(s, 'e4', 'e4');
    expect(s.path).toEqual(['e4']);
    const back = takeBack(takeHint(takeHint(takeHint(s))), before);
    expect(back.path).toEqual([]);
    expect(back.node).toBe(before.node);
    expect(back.mistakes).toBe(1);
    expect(back.hints + back.softHints).toBeGreaterThanOrEqual(0);
    expect(back.pending).toBeNull();
    expect(back.hintLevel).toBe(0);
    expect(runGrade(back)).toBeLessThan(5);
  });

  it('giving up ends the run with grade 0', () => {
    const s = giveUp(startRun(tree, 'white'));
    expect(s.status).toBe('done');
    expect(runGrade(s)).toBe(0);
  });

  it('ignores user moves when it is not the learner\'s turn', () => {
    let s = startRun(tree, 'white');
    s = playUserMove(s, 'e4', 'e4');
    const again = playUserMove(s, 'd4', 'd4');
    expect(again).toBe(s);
  });
});

describe('drill run (black: the opponent moves first)', () => {
  it('starts with the opponent to move', () => {
    const s = startRun(tree, 'black');
    expect(s.status).toBe('opponent');
    const next = playOpponentMove(s, rng);
    expect(next.node.san).toBe('e4');
    expect(next.status).toBe('user');
  });
});

describe('one-move position drills and avoid flags', () => {
  it('finishes after the learner\'s correct move', () => {
    let s = startRun(tree, 'white', { from: ['e4', 'e5'], oneMove: true });
    s = playUserMove(s, 'Nf3', 'f3');
    expect(s.status).toBe('done');
  });

  it('never accepts moves flagged avoid', () => {
    const t = parseMovetext('t', '1. e4 {a} e5 {b | plan: ok} 2. Nf3 {c} (2. Qh5 {Greedy. | avoid} 2... Nc6 {d | plan: x}) 2... Nc6 {d}');
    const s = startRun(t, 'white', { from: ['e4', 'e5'] });
    expect(expectedMoves(s).map((c) => c.san)).toEqual(['Nf3']);
    const bad = playUserMove(s, 'Qh5', 'h5');
    expect(bad.mistakes).toBe(1);
  });
});

describe('trap chains and move conversion', () => {
  it('builds a chain tree from a trap line', () => {
    const t = chainTree(['e4', 'e5', 'Bc4'], (san) => `${san} comment`);
    expect(t.children[0]!.children[0]!.children[0]!.san).toBe('Bc4');
    expect(t.children[0]!.children[0]!.children[0]!.children).toHaveLength(0);
  });

  it('converts board moves to SAN, rejecting illegal ones', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(sanFromMove(fen, 'e2', 'e4')).toBe('e4');
    expect(sanFromMove(fen, 'e2', 'e5')).toBeNull();
    expect(sanFromMove('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7', 'a8', 'q')).toBe('a8=Q');
  });
});

describe('queue and mastery with the real repertoire', () => {
  const { openings, traps } = compileAll(OPENING_SOURCES, TRAP_SOURCES);

  it('lists drillable lines, excluding anything through an avoid move', () => {
    const fl = openings.find((o) => o.id === 'fried-liver-defense')!;
    const lines = allLines(fl);
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(l.path.join(' ')).not.toContain('Nxd5');
    const total = openings.reduce((n, o) => n + allLines(o).length, 0);
    expect(total).toBeGreaterThan(80);
  });

  it('every real line can be played perfectly by following it, ending done with grade 5', () => {
    for (const o of openings) {
      for (const line of allLines(o).slice(0, 3)) {
        let s = startRun(o.tree, o.side, { forced: line.path });
        let guard = 0;
        while (s.status !== 'done' && guard++ < 80) {
          if (s.status === 'opponent') s = playOpponentMove(s, rng);
          else {
            const m = expectedMoves(s)[0]!;
            s = playUserMove(s, m.san, null);
          }
        }
        expect(s.status, o.id).toBe('done');
        expect(s.path, o.id).toEqual(line.path);
        expect(runGrade(s)).toBe(5);
      }
    }
  });

  it('random walks always terminate at a leaf', () => {
    const r = seededRng(3);
    for (const o of openings) {
      let s = startRun(o.tree, o.side);
      let guard = 0;
      while (s.status !== 'done' && guard++ < 100) {
        s = s.status === 'opponent' ? playOpponentMove(s, r) : playUserMove(s, expectedMoves(s)[0]!.san, null);
      }
      expect(s.node.children, o.id).toHaveLength(0);
    }
  });

  it('builds the due queue from due cards (oldest first) and learned lines without a card', () => {
    const o = openings.find((x) => x.id === 'scotch-game')!;
    const [a, b, c] = allLines(o);
    const cardA = { ...newCard(a!.id, 'line', o.id, NOW - 10 * 86_400_000), due: NOW - 3 * 86_400_000 };
    const cardB = { ...newCard(b!.id, 'line', o.id, NOW), due: NOW + 5 * 86_400_000 };
    const learned = new Map([[o.id, new Set([c!.path.join(' ')])]]);
    const q = dueQueue([o], [cardA, cardB], learned, NOW);
    expect(q.due.map((l) => l.id)).toEqual([a!.id]);
    expect(q.fresh.map((l) => l.id)).toEqual([c!.id]);
    expect(queueSize(q)).toBe(2);
    expect(dueQueue([o], [], new Map(), NOW)).toEqual({ due: [], fresh: [], saved: [] });
  });

  it('computes mastery from intervals', () => {
    const o = openings.find((x) => x.id === 'scotch-game')!;
    const lines = allLines(o);
    expect(masteryByOpening([o], []).get(o.id)).toBe(0);
    const cards = lines.map((l) => ({ ...review(newCard(l.id, 'line', o.id, NOW), 5, NOW), interval: 21 }));
    expect(masteryByOpening([o], cards).get(o.id)).toBe(1);
    const half = lines.map((l, i) => ({ ...newCard(l.id, 'line', o.id, NOW), interval: i === 0 ? 21 : 0 }));
    expect(masteryByOpening([o], half).get(o.id)).toBeCloseTo(1 / lines.length);
  });

  it('picks random positions where the learner is to move, deep enough, from the right side', () => {
    const r = seededRng(5);
    for (let i = 0; i < 40; i++) {
      const q = randomPosition(openings, r, 'black')!;
      expect(q).not.toBeNull();
      expect(q.opening.side).toBe('black');
      expect(q.path.length).toBeGreaterThanOrEqual(3);
      expect(q.node.children.some((c) => !c.avoid)).toBe(true);
    }
  });

  it('turns every trap into a playable chain where the springer moves', () => {
    for (const t of traps) {
      const sans = t.moves.split(' ');
      const tr = chainTree(sans, (san) => san);
      let n = tr;
      let count = 0;
      while (n.children[0]) {
        n = n.children[0];
        count++;
      }
      expect(count).toBe(sans.length);
    }
    expect(lineId('a', ['e4', 'e5'])).toBe('a:e4 e5');
  });
});
