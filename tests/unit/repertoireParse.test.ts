import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { RepertoireError, countNodes, parseAnnotation, parseMovetext, walk } from '@/lib/repertoire/parse';

describe('movetext parser', () => {
  it('builds a tree with variations and annotations', () => {
    const root = parseMovetext(
      't',
      `1. e4 {Centre. | plan: Reply ...e5 | arrow: e2e4 green} 1... e5 {Copy.}
       (1... c5 {Sicilian. | plan: Develop.} 2. Nf3 {Knight.})
       2. Nf3 {Attack e5.}`,
    );
    expect(root.children).toHaveLength(1);
    const e4 = root.children[0]!;
    expect(e4.san).toBe('e4');
    expect(e4.comment).toBe('Centre.');
    expect(e4.plan).toBe('Reply ...e5');
    expect(e4.arrows).toEqual([{ from: 'e2', to: 'e4', color: 'green' }]);
    expect(e4.children.map((c) => c.san)).toEqual(['e5', 'c5']);
    expect(e4.children[0]!.isMainLine).toBe(true);
    expect(e4.children[1]!.isMainLine).toBe(false);
    expect(e4.children[0]!.children[0]!.san).toBe('Nf3');
    expect(e4.children[1]!.children[0]!.san).toBe('Nf3');
    expect(countNodes(root)).toBe(5);
  });

  it('computes the position after every move', () => {
    const root = parseMovetext('t', '1. e4 {x} e5 {y} 2. Nf3 {z}');
    walk(root, (n, parent) => {
      if (!parent) return;
      const c = new Chess(parent.fen);
      c.move(n.san);
      expect(c.fen()).toBe(n.fen);
    });
  });

  it('fails on an illegal move and says where', () => {
    expect(() => parseMovetext('t', '1. e4 e5 2. Nf6')).toThrow(/illegal move "Nf6"/);
  });

  it('fails on non-canonical SAN so typos cannot hide', () => {
    expect(() => parseMovetext('t', '1. e4 e5 2. Ngf3')).toThrow(/write "Nf3"/);
  });

  it('fails on duplicate branches, unbalanced parens and stray annotations', () => {
    expect(() => parseMovetext('t', '1. e4 e5 (1... e5)')).toThrow(/duplicate/);
    expect(() => parseMovetext('t', '1. e4 e5 (1... c5')).toThrow(/unterminated/);
    expect(() => parseMovetext('t', '1. e4 e5) 2. Nf3')).toThrow(/unbalanced/);
    expect(() => parseMovetext('t', '1. e4 {a} {b}')).toThrow(/two annotations/);
    expect(() => parseMovetext('t', '(1. e4) e5')).toThrow(RepertoireError);
  });

  it('accepts glyphs, move numbers glued to moves, and results', () => {
    const root = parseMovetext('t', '1.e4! e5?! 2.Nf3 $1 *');
    expect(countNodes(root)).toBe(3);
  });

  it('parses annotation segments', () => {
    const a = parseAnnotation('Why. | plan: Do it. | trap: legal-mate | avoid | arrow: a1a2 red', 't', 'x');
    expect(a).toMatchObject({ comment: 'Why.', plan: 'Do it.', trap: 'legal-mate', avoid: true });
    expect(a.arrows).toEqual([{ from: 'a1', to: 'a2', color: 'red' }]);
    expect(() => parseAnnotation('Why. | arrow: z9z9', 't', 'x')).toThrow(/bad arrow/);
    expect(() => parseAnnotation('Why. | nonsense', 't', 'x')).toThrow(/unknown annotation/);
  });
});
