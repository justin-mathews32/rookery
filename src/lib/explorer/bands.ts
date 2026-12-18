export interface RatingBand {
  id: string;
  label: string;
  /** Short text for the UI. */
  range: string;
  /** Buckets sent to the explorer. */
  ratings: readonly number[];
}

// The API groups players into buckets that start at 0, 1000, 1200, 1400, 1600, 1800, 2000, 2200 and 2500.
export const RATING_BANDS: readonly RatingBand[] = [
  { id: 'beginner', label: 'Beginner', range: 'under 1200', ratings: [0, 1000] },
  { id: 'club', label: 'Club', range: '1000–1399', ratings: [1000, 1200] },
  { id: 'intermediate', label: 'Intermediate', range: '1400–1799', ratings: [1400, 1600] },
  { id: 'advanced', label: 'Advanced', range: '1800–2199', ratings: [1800, 2000] },
  { id: 'expert', label: 'Expert', range: '2200+', ratings: [2200, 2500] },
  { id: 'all', label: 'Everyone', range: 'all ratings', ratings: [0, 1000, 1200, 1400, 1600, 1800, 2000, 2200, 2500] },
];

/** The default matches the popularity data that ships with the site (1000–1399), so numbers agree everywhere. */
export const DEFAULT_BAND_ID = 'club';

export const DEFAULT_SPEEDS: readonly string[] = ['blitz', 'rapid', 'classical'];

export function getBand(id: string): RatingBand {
  return RATING_BANDS.find((b) => b.id === id) ?? RATING_BANDS.find((b) => b.id === DEFAULT_BAND_ID)!;
}
