import { GraduationCap, Microscope, Target, type LucideIcon } from 'lucide-react';

export type SectionId = 'learn' | 'drill' | 'analyze';

export interface SectionTab {
  to: string;
  label: string;
}

export interface Section {
  id: SectionId;
  label: string;
  icon: LucideIcon;
  /** Where the sidebar item goes. */
  to: string;
  /** One line under the section name (tooltips, collapsed sidebar). */
  hint: string;
  tabs: readonly SectionTab[];
}

/**
 * The three places the site is organized into. Every older screen lives in one of them as a tab, so no
 * feature is lost; the URLs of those screens did not change.
 */
export const SECTIONS: readonly Section[] = [
  {
    id: 'learn',
    label: 'Learn',
    icon: GraduationCap,
    to: '/learn',
    hint: 'Study openings move by move',
    tabs: [
      { to: '/learn', label: 'Lessons' },
      { to: '/openings', label: 'Browse all' },
    ],
  },
  {
    id: 'drill',
    label: 'Drill',
    icon: Target,
    to: '/drill',
    hint: 'Practice by playing the moves',
    tabs: [
      { to: '/drill', label: 'Practice' },
      { to: '/play', label: 'Play it out' },
      { to: '/progress', label: 'Progress' },
    ],
  },
  {
    id: 'analyze',
    label: 'Analyze',
    icon: Microscope,
    to: '/review',
    hint: 'Review a game or a position',
    tabs: [
      { to: '/review', label: 'Games' },
      { to: '/analysis', label: 'Board' },
      { to: '/explore', label: 'Position' },
    ],
  },
];

const FIRST_SEGMENT: Record<string, SectionId> = {
  '': 'learn',
  learn: 'learn',
  openings: 'learn',
  drill: 'drill',
  play: 'drill',
  progress: 'drill',
  review: 'analyze',
  analysis: 'analyze',
  explore: 'analyze',
};

/** The section a path belongs to, or null for pages outside the three (Settings). */
export function sectionOf(pathname: string): Section | null {
  const first = pathname.split('/')[1] ?? '';
  const id = FIRST_SEGMENT[first];
  return id ? (SECTIONS.find((s) => s.id === id) ?? null) : null;
}

/** The tab of a section that a path is on (a lesson page belongs to the Lessons tab). */
export function activeTab(section: Section, pathname: string): SectionTab | null {
  const first = `/${pathname.split('/')[1] ?? ''}`;
  return section.tabs.find((t) => t.to === first) ?? (first === '/' ? (section.tabs[0] ?? null) : null);
}
