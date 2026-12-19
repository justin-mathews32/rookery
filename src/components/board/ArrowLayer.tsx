import {
  arrowPath,
  arrowShape,
  pts,
  SHAFT_WIDTH,
  squareToXY,
  type Orientation,
} from '@/lib/board/arrowGeometry';

/** orange: your arrows; red: your squares; green: hints; blue: the engine; yellow: spare (Alt). */
export type MarkColor = 'orange' | 'red' | 'green' | 'blue' | 'yellow';

/** An arrow (from → to) or a highlighted square (no `to`). */
export interface Mark {
  from: string;
  to?: string;
  color: MarkColor;
}

// Colors come from the --ann-* tokens (theme.css). Semi-transparent, so pieces show through.
const ARROW_FILL: Record<MarkColor, string> = {
  orange: 'var(--ann-orange)',
  red: 'var(--ann-red)',
  green: 'var(--ann-green)',
  blue: 'var(--ann-blue)',
  yellow: 'var(--ann-yellow)',
};
const squareFill = (c: MarkColor): string => `color-mix(in oklab, ${ARROW_FILL[c]} 62%, transparent)`;

export function asMarkColor(brush: string | undefined): MarkColor {
  return brush === 'orange' || brush === 'red' || brush === 'blue' || brush === 'yellow' ? brush : 'green';
}

/** Draws arrows and square highlights over the board. It never intercepts the pointer. */
export function ArrowLayer({
  marks,
  orientation,
  ghost,
  size,
}: {
  marks: readonly Mark[];
  orientation: Orientation;
  ghost?: Mark | null;
  /** Exact pixel size of the 8x8 grid when it is smaller than the board element. */
  size?: number | null;
}) {
  const all = ghost ? [...marks, ghost] : marks;
  const squares = all.filter((m) => !m.to || m.to === m.from);
  const arrows = all.filter((m) => m.to && m.to !== m.from);
  return (
    <svg
      viewBox="0 0 8 8"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      aria-hidden="true"
      data-testid="arrow-layer"
      style={size ? { width: size, height: size } : undefined}
    >
      {squares.map((m, i) => {
        const c = squareToXY(m.from, orientation);
        return (
          <rect
            key={`s-${i}-${m.from}`}
            data-mark="square"
            x={c.x - 0.5}
            y={c.y - 0.5}
            width={1}
            height={1}
            style={{ fill: squareFill(m.color) }}
            opacity={ghost && m === ghost ? 0.6 : 1}
          />
        );
      })}
      {arrows.map((m, i) => {
        const shape = arrowShape(arrowPath(m.from, m.to!, orientation));
        const fill = ARROW_FILL[m.color];
        return (
          <g
            key={`a-${i}-${m.from}${m.to}`}
            data-mark="arrow"
            data-arrow={`${m.from}${m.to}`}
            opacity={ghost && m === ghost ? 0.6 : 0.8}
          >
            <polyline
              points={pts(shape.shaft)}
              fill="none"
              style={{ stroke: fill }}
              strokeWidth={SHAFT_WIDTH}
              strokeLinejoin="round"
              strokeLinecap="butt"
            />
            <polygon
              points={pts(shape.head)}
              style={{ fill, stroke: fill }}
              strokeWidth={0.02}
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
