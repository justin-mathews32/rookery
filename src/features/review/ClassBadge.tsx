import { readableOn } from '@/lib/contrast';
import { CLASSIFICATION_COLOR, CLASSIFICATION_LABEL } from '@/lib/review/build';
import { CLASS_ICONS, iconBody } from '@/lib/review/classIcons';
import type { Classification } from '@/lib/review/classify';

export function ClassBadge({ c, size = 20 }: { c: Classification; size?: number }) {
  const bg = CLASSIFICATION_COLOR[c];
  const fg = readableOn(bg);
  const icon = CLASS_ICONS[c];
  return (
    <span
      role="img"
      aria-label={CLASSIFICATION_LABEL[c]}
      title={CLASSIFICATION_LABEL[c]}
      data-class={c}
      data-icon={icon.kind === 'svg' ? 'svg' : 'text'}
      className="inline-flex shrink-0 items-center justify-center rounded-full font-extrabold"
      style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.5, lineHeight: 1 }}
    >
      {icon.kind === 'text' ? (
        icon.text
      ) : (
        <svg
          viewBox="0 0 24 24"
          width={size * 0.66}
          height={size * 0.66}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: iconBody(c, fg) }}
        />
      )}
    </span>
  );
}

/** SVG for the board corner badge (drawn in a 100x100 square). */
export function badgeSvg(c: Classification): string {
  const bg = CLASSIFICATION_COLOR[c];
  const fg = readableOn(bg);
  const icon = CLASS_ICONS[c];
  const inner =
    icon.kind === 'text'
      ? `<text x="82" y="19" text-anchor="middle" dominant-baseline="central" font-family="sans-serif" font-weight="800" font-size="19" fill="${fg}">${icon.text}</text>`
      : `<svg x="69" y="5" width="26" height="26" viewBox="0 0 24 24">${iconBody(c, fg)}</svg>`;
  return `<circle cx="82" cy="18" r="17" fill="${bg}" style="stroke:var(--color-panel)" stroke-width="2"/>${inner}`;
}
