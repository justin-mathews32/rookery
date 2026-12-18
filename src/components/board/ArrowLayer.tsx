import {
  arrowPath,
  arrowShape,
  pts,
  SHAFT_WIDTH,
  squareToXY,
  type Orientation,
} from '@/lib/board/arrowGeometry';

export type MarkColor = 'green' | 'red' | 'blue' | 'yellow';

/** An arrow (from → to) or a highlighted square (no `to`). */
export interface Mark {
  from: string;
  to?: string;
  color: MarkColor;
}

// Semi-transparent, like the arrows on big chess sites: they sit above the pieces without hiding them.
const COLORS: Record<MarkColor, { fill: string; edge: string }> = {
  green: { fill: '#58b947', edge: '#2d7a2a' },
  red: { fill: '#e8473f', edge: '#9d2420' },
  blue: { fill: '#4a95e3', edge: '#245f9e' },
  yellow: { fill: '#f6b91c', edge: '#b07f0b' },
};
const SQUARE_FILL: Record<MarkColor, string> = {
  green: 'rgba(88, 185, 71, 0.8)',
  red: 'rgba(235, 97, 80, 0.8)',
  blue: 'rgba(74, 149, 227, 0.8)',
  yellow: 'rgba(246, 185, 28, 0.8)',
};

export function asMarkColor(brush: string | undefined): MarkColor {
  return brush === 'red' || brush === 'blue' || brush === 'yellow' ? brush : 'green';
}

/** Draws arrows and square highlights over the board. It never intercepts the pointer. */
export function ArrowLayer({
  marks,
  orientation,
  ghost,
}: {
  marks: readonly Mark[];
  orientation: Orientation;
  ghost?: Mark | null;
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
            fill={SQUARE_FILL[m.color]}
            opacity={ghost && m === ghost ? 0.6 : 1}
          />
        );
      })}
      {arrows.map((m, i) => {
        const shape = arrowShape(arrowPath(m.from, m.to!, orientation));
        const col = COLORS[m.color];
        return (
          <g
            key={`a-${i}-${m.from}${m.to}`}
            data-mark="arrow"
            data-arrow={`${m.from}${m.to}`}
            opacity={ghost && m === ghost ? 0.6 : 0.85}
          >
            <polyline
              points={pts(shape.shaft)}
              fill="none"
              stroke={col.fill}
              strokeWidth={SHAFT_WIDTH}
              strokeLinejoin="round"
              strokeLinecap="butt"
            />
            <polygon
              points={pts(shape.head)}
              fill={col.fill}
              stroke={col.fill}
              strokeWidth={0.02}
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
