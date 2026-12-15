import { describe, expect, it } from 'vitest';
import { parseBestMove, parseIdName, parseInfo, parseSpinOption } from '@/engine/uci';

const LINE =
  'info depth 12 seldepth 19 multipv 2 score cp -30 nodes 52698 nps 521762 hashfull 16 time 101 pv e7e6 d2d4 d7d5 e4e5';

describe('uci parsing', () => {
  it('parses an info line and converts to White POV', () => {
    const black = parseInfo(LINE, 'b')!;
    expect(black.depth).toBe(12);
    expect(black.multipv).toBe(2);
    expect(black.score).toEqual({ kind: 'cp', value: 30 }); // -30 for Black = +30 for White
    expect(black.pv).toEqual(['e7e6', 'd2d4', 'd7d5', 'e4e5']);
    expect(black.nodes).toBe(52698);
    expect(parseInfo(LINE, 'w')!.score.value).toBe(-30);
  });

  it('parses mate scores with sign', () => {
    const l = parseInfo('info depth 8 multipv 1 score mate -3 nodes 10 pv a1a2', 'w')!;
    expect(l.score).toEqual({ kind: 'mate', value: -3 });
    expect(parseInfo('info depth 8 multipv 1 score mate 2 pv a1a2', 'b')!.score).toEqual({ kind: 'mate', value: -2 });
  });

  it('defaults multipv to 1', () => {
    expect(parseInfo('info depth 5 score cp 10 pv e2e4', 'w')!.multipv).toBe(1);
  });

  it('ignores lines without an exact evaluation', () => {
    expect(parseInfo('info string NNUE evaluation using nn.nnue', 'w')).toBeNull();
    expect(parseInfo('info depth 5 currmove e2e4 currmovenumber 1', 'w')).toBeNull();
    expect(parseInfo('info depth 9 score cp 50 lowerbound pv e2e4', 'w')).toBeNull();
    expect(parseInfo('info depth 9 score cp 50 upperbound pv e2e4', 'w')).toBeNull();
    expect(parseInfo('readyok', 'w')).toBeNull();
  });

  it('parses bestmove', () => {
    expect(parseBestMove('bestmove e7e5 ponder g1f3')).toEqual({ move: 'e7e5', ponder: 'g1f3' });
    expect(parseBestMove('bestmove e2e4')).toEqual({ move: 'e2e4', ponder: undefined });
    expect(parseBestMove('bestmove (none)')?.move).toBeNull();
    expect(parseBestMove('info depth 1')).toBeNull();
  });

  it('parses option and id lines from the real engine', () => {
    expect(parseSpinOption('option name UCI_Elo type spin default 1320 min 1320 max 3190')).toEqual([
      'UCI_Elo',
      { default: 1320, min: 1320, max: 3190 },
    ]);
    expect(parseSpinOption('option name Skill Level type spin default 20 min 0 max 20')?.[0]).toBe('Skill Level');
    expect(parseSpinOption('option name Ponder type check default false')).toBeNull();
    expect(parseIdName('id name Stockfish 19 Lite WASM')).toBe('Stockfish 19 Lite WASM');
  });
});
