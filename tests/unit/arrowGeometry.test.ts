import { describe, expect, it } from 'vitest';
import { arrowPath, arrowShape, isKnightMove, squareFromPoint, squareToXY } from '@/lib/board/arrowGeometry';

describe('arrow geometry', () => {
  it('maps squares to the viewer\'s coordinates for both orientations', () => {
    expect(squareToXY('a8', 'white')).toEqual({ x: 0.5, y: 0.5 });
    expect(squareToXY('h1', 'white')).toEqual({ x: 7.5, y: 7.5 });
    expect(squareToXY('a8', 'black')).toEqual({ x: 7.5, y: 7.5 });
    expect(squareToXY('e2', 'white')).toEqual({ x: 4.5, y: 6.5 });
  });

  it('finds the square under a point and rejects points outside', () => {
    expect(squareFromPoint(10, 10, 800, 800, 'white')).toBe('a8');
    expect(squareFromPoint(790, 790, 800, 800, 'white')).toBe('h1');
    expect(squareFromPoint(10, 10, 800, 800, 'black')).toBe('h1');
    expect(squareFromPoint(-1, 10, 800, 800, 'white')).toBeNull();
    expect(squareFromPoint(800, 10, 800, 800, 'white')).toBeNull();
  });

  it('recognises knight moves and bends their arrows', () => {
    expect(isKnightMove('g1', 'f3')).toBe(true);
    expect(isKnightMove('e2', 'e4')).toBe(false);
    const p = arrowPath('g1', 'f3', 'white');
    expect(p).toHaveLength(3);
    // g1 -> f3 is two squares up, one across: goes up first, then turns.
    expect(p[1]).toEqual({ x: p[0]!.x, y: p[2]!.y });
    expect(arrowPath('e2', 'e4', 'white')).toHaveLength(2);
  });

  it('puts the head tip near the target and the shaft end at the head base', () => {
    const s = arrowShape(arrowPath('e2', 'e4', 'white'));
    const tip = s.head[0];
    expect(tip.x).toBeCloseTo(4.5);
    expect(tip.y).toBeGreaterThan(4.5); // pulled back from the centre of e4
    expect(tip.y).toBeLessThan(5.5);
    const end = s.shaft[s.shaft.length - 1]!;
    expect(end.y).toBeGreaterThan(tip.y); // base is behind the tip (further from the target)
    expect(s.head[1].y).toBeCloseTo(s.head[2].y);
  });

  it('does not produce a backwards head for adjacent squares', () => {
    const s = arrowShape(arrowPath('e2', 'e3', 'white'));
    expect(s.head[0].y).toBeLessThan(s.shaft[s.shaft.length - 1]!.y);
  });
});
