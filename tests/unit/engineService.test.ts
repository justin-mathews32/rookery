import { describe, expect, it } from 'vitest';
import { EngineService } from '@/engine/EngineService';
import { FakeWorker, tick } from './fakeWorker';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

function setup(autoBestOnStop = true) {
  const worker = new FakeWorker();
  worker.autoBestOnStop = autoBestOnStop;
  const engine = new EngineService(() => worker, { infoIntervalMs: 0 });
  return { worker, engine };
}

describe('EngineService', () => {
  it('reads the engine name and option ranges on init', async () => {
    const { engine } = setup();
    const info = await engine.init();
    expect(info.name).toBe('Fake Fish 1');
    expect(info.spin['UCI_Elo']).toEqual({ default: 1320, min: 1320, max: 3190 });
    expect(info.spin['Skill Level']?.max).toBe(20);
  });

  it('runs a search, applies MultiPV, and returns lines sorted with White-POV scores', async () => {
    const { engine, worker } = setup();
    const infos: number[] = [];
    const p = engine.search({ fen: AFTER_E4, multiPv: 2, limit: { depth: 10 }, onInfo: (l) => infos.push(l.length) });
    await tick(5);
    expect(worker.sent).toContain('setoption name MultiPV value 2');
    expect(worker.sent).toContain(`position fen ${AFTER_E4}`);
    expect(worker.sent).toContain('go depth 10');
    worker.emit('info depth 10 multipv 2 score cp -20 pv d7d5 e4d5');
    worker.emit('info depth 10 multipv 1 score cp -35 pv e7e5 g1f3');
    worker.emit('bestmove e7e5 ponder g1f3');
    const res = await p;
    expect(res.cancelled).toBe(false);
    expect(res.bestMove).toBe('e7e5');
    expect(res.ponder).toBe('g1f3');
    // Black to move: engine's -35 is +35 for White.
    expect(res.lines.map((l) => [l.multipv, l.score.value])).toEqual([[1, 35], [2, 20]]);
    expect(infos.length).toBeGreaterThan(0);
  });

  it('keeps the deepest line per multipv', async () => {
    const { engine, worker } = setup();
    const p = engine.search({ fen: START, limit: { depth: 5 } });
    await tick(5);
    worker.emit('info depth 6 multipv 1 score cp 30 pv e2e4');
    worker.emit('info depth 4 multipv 1 score cp 99 pv a2a3');
    worker.emit('bestmove e2e4');
    expect((await p).lines[0]?.score.value).toBe(30);
  });

  it('cancels the running search and starts the newer one only after bestmove', async () => {
    const { engine, worker } = setup(false);
    const first = engine.search({ fen: START, limit: { depth: 20 } });
    await tick(5);
    expect(worker.goCommands()).toHaveLength(1);
    const second = engine.search({ fen: AFTER_E4, limit: { depth: 20 } });
    await tick(5);
    // `stop` sent, but no second `go` yet: the old bestmove has not arrived.
    expect(worker.sent.filter((s) => s === 'stop')).toHaveLength(1);
    expect(worker.goCommands()).toHaveLength(1);
    worker.emit('bestmove e2e4'); // answer to the first search
    const r1 = await first;
    expect(r1.cancelled).toBe(true);
    await tick(5);
    expect(worker.goCommands()).toHaveLength(2);
    expect(worker.sent.lastIndexOf(`position fen ${AFTER_E4}`)).toBeGreaterThan(worker.sent.indexOf('stop'));
    worker.emit('info depth 8 multipv 1 score cp -10 pv e7e5');
    worker.emit('bestmove e7e5');
    const r2 = await second;
    expect(r2.cancelled).toBe(false);
    expect(r2.bestMove).toBe('e7e5');
  });

  it('only keeps the newest of several waiting searches', async () => {
    const { engine, worker } = setup(false);
    const a = engine.search({ fen: START, limit: { depth: 20 } });
    await tick(5);
    const b = engine.search({ fen: START, limit: { depth: 21 } });
    const c = engine.search({ fen: AFTER_E4, limit: { depth: 22 } });
    expect((await b).cancelled).toBe(true);
    worker.emit('bestmove e2e4');
    expect((await a).cancelled).toBe(true);
    await tick(5);
    expect(worker.goCommands()).toEqual(['go depth 20', 'go depth 22']);
    worker.emit('bestmove e7e5');
    expect((await c).cancelled).toBe(false);
  });

  it('does not emit onInfo for a cancelled search', async () => {
    const { engine, worker } = setup(false);
    let calls = 0;
    const p = engine.search({ fen: START, limit: { depth: 20 }, onInfo: () => calls++ });
    await tick(5);
    engine.cancel();
    worker.emit('info depth 9 multipv 1 score cp 10 pv e2e4');
    worker.emit('bestmove e2e4');
    expect((await p).cancelled).toBe(true);
    await tick(5);
    expect(calls).toBe(0);
  });

  it('applies strength options only when they change, clamped to the engine range', async () => {
    const { engine, worker } = setup();
    const run = async (opts: Parameters<typeof engine.search>[0]['options']) => {
      const p = engine.search({ fen: START, limit: { movetimeMs: 50 }, options: opts });
      await tick(5);
      worker.emit('bestmove e2e4');
      await p;
    };
    await run({ limitStrength: true, uciElo: 1000, skillLevel: 5 });
    expect(worker.sent).toContain('setoption name UCI_LimitStrength value true');
    expect(worker.sent).toContain('setoption name UCI_Elo value 1320'); // clamped up to the floor
    expect(worker.sent).toContain('setoption name Skill Level value 5');
    const before = worker.sent.length;
    await run({ limitStrength: true, uciElo: 1000, skillLevel: 5 });
    expect(worker.sent.slice(before).some((s) => s.startsWith('setoption'))).toBe(false);
    await run(undefined); // back to full strength
    expect(worker.sent).toContain('setoption name UCI_LimitStrength value false');
    expect(worker.sent).toContain('setoption name Skill Level value 20');
  });

  it('supports movetime and nodes limits', async () => {
    const { engine, worker } = setup();
    const p = engine.search({ fen: START, limit: { movetimeMs: 250, nodes: 1000 } });
    await tick(5);
    worker.emit('bestmove e2e4');
    await p;
    expect(worker.goCommands()[0]).toBe('go movetime 250 nodes 1000');
  });

  it('reports no move when the position has none', async () => {
    const { engine, worker } = setup();
    const p = engine.search({ fen: START, limit: { depth: 1 } });
    await tick(5);
    worker.emit('bestmove (none)');
    expect((await p).bestMove).toBeNull();
  });

  it('dispose terminates the worker', async () => {
    const { engine, worker } = setup();
    await engine.init();
    engine.dispose();
    expect(worker.terminated).toBe(true);
  });
});
