import { describe, expect, it } from 'vitest';
import { OPENING_SOURCES } from '@/data/repertoire/index';
import { AUTO_BRANCHES } from '@/data/repertoire/branches.auto';
import { compileOpening } from '@/lib/repertoire/compile';
import { walk } from '@/lib/repertoire/parse';

const london = OPENING_SOURCES.find((o) => o.id === 'london-system')!;
const count = (src: typeof london, branches: Parameters<typeof compileOpening>[1]) => {
  let n = 0;
  walk(compileOpening(src, branches).tree, () => n++);
  return n;
};

describe('branch grafting', () => {
  it('adds a new opponent reply and your answer at the named position', () => {
    const base = count(london, []);
    const extra = [
      {
        id: 'london-system',
        at: '1. d4',
        add: '1... f5 {Black plays the Dutch idea. | plan: Develop with Bf4.} 2. Bf4 {Natural development.}',
      },
    ];
    expect(count(london, extra)).toBe(base + 2);
  });

  it('rejects a branch that adds nothing new', () => {
    const dup = [
      { id: 'london-system', at: '1. d4', add: '1... d5 {Black copies you. | plan: Play Bf4 now.}' },
    ];
    expect(() => compileOpening(london, dup)).toThrow(/adds nothing new/);
  });

  it('rejects an illegal grafted move', () => {
    const bad = [
      { id: 'london-system', at: '1. d4', add: '1... e4 {Not legal here. | plan: Nothing to do.}' },
    ];
    expect(() => compileOpening(london, bad)).toThrow();
  });

  it('ships generated branches that all target real openings', () => {
    const ids = new Set(OPENING_SOURCES.map((o) => o.id));
    expect(AUTO_BRANCHES.length).toBeGreaterThan(0);
    for (const b of AUTO_BRANCHES) expect(ids.has(b.id)).toBe(true);
  });
});
