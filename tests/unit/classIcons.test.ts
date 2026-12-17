import { describe, expect, it } from 'vitest';
import { CLASSIFICATION_ORDER } from '@/lib/review/classify';
import { CLASS_ICONS, iconBody } from '@/lib/review/classIcons';

describe('move-quality icons', () => {
  it('every classification has an icon', () => {
    for (const c of CLASSIFICATION_ORDER) expect(CLASS_ICONS[c], c).toBeDefined();
  });

  it('Book is a vector open-book (two pages), Good is a checkmark, Excellent a thumbs-up, Best a star', () => {
    expect(CLASS_ICONS.book.kind).toBe('svg');
    expect((iconBody('book', '#fff').match(/<path/g) ?? []).length).toBe(2); // left and right page
    expect(CLASS_ICONS.good.kind).toBe('svg');
    expect(iconBody('good', '#fff')).toContain('M4.8 12.6l5 5 9.6-10.6'); // a tick
    expect(CLASS_ICONS.excellent.kind).toBe('svg');
    expect(CLASS_ICONS.best.kind).toBe('svg');
    expect(CLASS_ICONS.good).not.toEqual(CLASS_ICONS.excellent);
  });

  it('the exclamation and question families keep their text glyphs', () => {
    expect(CLASS_ICONS.brilliant).toEqual({ kind: 'text', text: '!!' });
    expect(CLASS_ICONS.great).toEqual({ kind: 'text', text: '!' });
    expect(CLASS_ICONS.inaccuracy).toEqual({ kind: 'text', text: '?!' });
    expect(CLASS_ICONS.mistake).toEqual({ kind: 'text', text: '?' });
    expect(CLASS_ICONS.blunder).toEqual({ kind: 'text', text: '??' });
  });

  it('substitutes the colour into the icon and leaves no placeholder behind', () => {
    for (const c of CLASSIFICATION_ORDER) {
      if (CLASS_ICONS[c].kind !== 'svg') continue;
      const body = iconBody(c, '#123456');
      expect(body, c).toContain('#123456');
      expect(body, c).not.toContain('COLOR');
    }
    expect(iconBody('blunder', '#fff')).toBe('');
  });
});
