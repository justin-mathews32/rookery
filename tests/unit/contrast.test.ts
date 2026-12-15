import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio, readableOn } from '@/lib/contrast';
import { CLASSIFICATION_COLOR } from '@/lib/review/build';
import { BOARD_THEMES } from '@/lib/themes';

const css = readFileSync(join(process.cwd(), 'src/styles/theme.css'), 'utf8');
const token = (name: string): string => {
  const m = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{3,6})`).exec(css);
  if (!m) throw new Error(`missing token ${name}`);
  return m[1]!;
};

describe('colour contrast (WCAG 2.x)', () => {
  it('computes known ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5);
  });

  const surfaces = ['bg', 'panel', 'panel-2', 'raise'];
  // Body text and secondary text must reach AA (4.5:1) on every surface they sit on.
  for (const surface of surfaces) {
    it(`ink and muted text are readable on ${surface}`, () => {
      expect(contrastRatio(token('ink'), token(surface))).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(token('muted'), token(surface))).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('accent, warning and info text are readable on the panel colours', () => {
    for (const surface of ['panel', 'panel-2', 'bg']) {
      for (const t of ['accent', 'warn', 'info']) {
        expect(contrastRatio(token(t), token(surface)), `${t} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('error text (danger-text) is readable on the panel colours', () => {
    for (const surface of ['panel', 'panel-2', 'bg']) {
      expect(contrastRatio(token('danger-text'), token(surface)), `danger-text on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('primary button text is readable on the green button', () => {
    expect(contrastRatio(token('accent-ink'), token('accent'))).toBeGreaterThanOrEqual(4.5);
  });

  it('move-quality badges have readable glyphs (dark or white, whichever is better, at least 3:1 for large glyphs)', () => {
    for (const [name, bg] of Object.entries(CLASSIFICATION_COLOR)) {
      const fg = readableOn(bg);
      expect(contrastRatio(fg, bg), name).toBeGreaterThanOrEqual(3);
    }
  });

  it('board coordinates stay legible on both squares of every board theme', () => {
    for (const t of BOARD_THEMES) {
      // coordinates use a dark colour on light squares and white on dark squares
      expect(contrastRatio('#3c3c37', t.light), `${t.id} light`).toBeGreaterThanOrEqual(3);
      expect(contrastRatio('#ffffff', t.dark), `${t.id} dark`).toBeGreaterThanOrEqual(2.5);
    }
  });
});
