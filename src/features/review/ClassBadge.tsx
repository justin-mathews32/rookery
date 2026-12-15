import { readableOn } from '@/lib/contrast';
import { CLASSIFICATION_COLOR, CLASSIFICATION_GLYPH, CLASSIFICATION_LABEL } from '@/lib/review/build';
import type { Classification } from '@/lib/review/classify';

export function ClassBadge({ c, size = 20 }: { c: Classification; size?: number }) {
  return (
    <span
      role="img"
      aria-label={CLASSIFICATION_LABEL[c]}
      title={CLASSIFICATION_LABEL[c]}
      className="inline-flex shrink-0 items-center justify-center rounded-full font-extrabold"
      style={{ width: size, height: size, background: CLASSIFICATION_COLOR[c], color: readableOn(CLASSIFICATION_COLOR[c]), fontSize: size * 0.5, lineHeight: 1 }}
    >
      {CLASSIFICATION_GLYPH[c]}
    </span>
  );
}

/** SVG for the board corner badge (drawn in a 100x100 square). */
export function badgeSvg(c: Classification): string {
  return `<circle cx="82" cy="18" r="17" fill="${CLASSIFICATION_COLOR[c]}" stroke="#262421" stroke-width="2"/><text x="82" y="19" text-anchor="middle" dominant-baseline="central" font-family="sans-serif" font-weight="800" font-size="19" fill="${readableOn(CLASSIFICATION_COLOR[c])}">${CLASSIFICATION_GLYPH[c]}</text>`;
}
