// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { pieceUrl } from '@/lib/themes';

describe('pieceUrl', () => {
  it('is absolute, so a CSS variable holding it resolves the same whatever stylesheet uses it', () => {
    const url = pieceUrl('cburnett', 'wK');
    expect(url).toMatch(/^https?:\/\//);
    expect(url).toMatch(/\/pieces\/cburnett\/wK\.svg$/);
    expect(url).not.toContain('/assets/');
  });
});
