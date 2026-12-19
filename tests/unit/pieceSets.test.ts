import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PIECE_CODES, PIECE_SETS } from '../../src/lib/themes';

describe('piece sets', () => {
  it('offers at least a dozen sets, each with a credit', () => {
    expect(PIECE_SETS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(PIECE_SETS.map((p) => p.id)).size).toBe(PIECE_SETS.length);
    for (const p of PIECE_SETS) expect(p.credit.length).toBeGreaterThan(3);
  });

  it('has all twelve piece images for every set', () => {
    for (const p of PIECE_SETS) {
      for (const code of PIECE_CODES) {
        expect(existsSync(`public/pieces/${p.id}/${code}.svg`), `${p.id}/${code}`).toBe(true);
      }
    }
  });

  it('lists every set in the license file and never ships a non-commercial one', () => {
    const lic = readFileSync('public/pieces/LICENSES.md', 'utf8');
    for (const p of PIECE_SETS) expect(lic).toContain(p.id);
    expect(lic).not.toMatch(/\bNC\b/);
  });
});
