import { describe, expect, it } from 'vitest';
import { LOOKS, getLook, isLook, isModePref, resolveMode } from '@/lib/look';
import { LOOK_BOARD, resolveBoardTheme } from '@/lib/themes';

describe('looks and modes', () => {
  it('there are three looks, each described with swatches for both modes', () => {
    expect(LOOKS.map((l) => l.id)).toEqual(['midnight', 'paper', 'minimal']);
    for (const l of LOOKS) {
      expect(l.swatch.dark.bg).toMatch(/^#/);
      expect(l.swatch.light.accent).toMatch(/^#/);
      expect(l.fonts.length).toBeGreaterThan(2);
    }
    expect(getLook('paper').label).toBe('Paper & Wood');
  });
  it('validates saved values and resolves "device" from the system preference', () => {
    expect(isLook('paper')).toBe(true);
    expect(isLook('neon')).toBe(false);
    expect(isModePref('system')).toBe(true);
    expect(isModePref('auto')).toBe(false);
    expect(resolveMode('light', true)).toBe('light');
    expect(resolveMode('dark', false)).toBe('dark');
    expect(resolveMode('system', true)).toBe('dark');
    expect(resolveMode('system', false)).toBe('light');
  });
});

describe('board theme', () => {
  it('"auto" follows the look, and a fixed choice wins', () => {
    expect(resolveBoardTheme('auto', 'paper').id).toBe(LOOK_BOARD.paper);
    expect(resolveBoardTheme('auto', 'midnight').id).toBe('green');
    expect(resolveBoardTheme('auto', 'minimal').id).toBe('blue');
    expect(resolveBoardTheme('gray', 'paper').id).toBe('gray');
  });
  it('every board gives its coordinates a color that differs from the square under it', () => {
    for (const look of ['midnight', 'paper', 'minimal'] as const) {
      const t = resolveBoardTheme('auto', look);
      expect(t.coordOnLight).not.toBe(t.light);
      expect(t.coordOnDark).not.toBe(t.dark);
    }
  });
});
