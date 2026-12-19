import { describe, expect, it } from 'vitest';
import { SECTIONS, activeTab, sectionOf } from '../../src/lib/sections';

describe('sections', () => {
  it('has exactly three: Learn, Drill, Analyze', () => {
    expect(SECTIONS.map((s) => s.label)).toEqual(['Learn', 'Drill', 'Analyze']);
  });

  it('puts every older screen in one section', () => {
    const where: Record<string, string> = {
      '/': 'learn',
      '/learn': 'learn',
      '/learn/scotch-game': 'learn',
      '/openings': 'learn',
      '/openings/scotch-game': 'learn',
      '/drill': 'drill',
      '/play': 'drill',
      '/progress': 'drill',
      '/review': 'analyze',
      '/review/abc': 'analyze',
      '/analysis': 'analyze',
      '/explore': 'analyze',
    };
    for (const [path, id] of Object.entries(where)) expect(sectionOf(path)?.id, path).toBe(id);
    expect(sectionOf('/settings')).toBeNull();
  });

  it('knows the tab a path is on', () => {
    const analyze = SECTIONS[2]!;
    expect(activeTab(analyze, '/explore')?.label).toBe('Position');
    expect(activeTab(analyze, '/review/abc')?.label).toBe('Games');
    expect(activeTab(SECTIONS[0]!, '/learn/scotch-game')?.label).toBe('Lessons');
  });
});
