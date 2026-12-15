import { useState } from 'react';

/** Mastery per opening id, 0..1. Filled from spaced-repetition data once drills exist (phase 5). */
export function useMastery(): Map<string, number> {
  const [map] = useState(() => new Map<string, number>());
  return map;
}

export type MasteryStatus = 'new' | 'learning' | 'mastered';
export function masteryStatus(v: number): MasteryStatus {
  if (v <= 0) return 'new';
  return v >= 0.8 ? 'mastered' : 'learning';
}
