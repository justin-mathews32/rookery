import { CLASSIFICATION_COLOR, KEY_KINDS } from '@/lib/review/build';
import type { MoveAnalysis } from '@/lib/review/classify';

/** White's win chance across the game. Click anywhere to jump to that position. */
export function EvalGraph({
  whiteWin, current, moves, onSelect,
}: { whiteWin: number[]; current: number; moves: MoveAnalysis[]; onSelect: (ply: number) => void }) {
  const W = 300;
  const H = 90;
  const n = Math.max(1, whiteWin.length - 1);
  const x = (i: number) => (i / n) * W;
  const y = (v: number) => H - (v / 100) * H;
  const line = whiteWin.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${line} L${W},${H} L0,${H} Z`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-24 w-full cursor-pointer rounded-lg bg-[#3a3835]"
      role="img"
      aria-label="Evaluation graph. Click to jump to a position."
      data-testid="eval-graph"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onSelect(Math.round(((e.clientX - r.left) / r.width) * n));
      }}
      preserveAspectRatio="none"
    >
      <path d={area} fill="#f1f1ef" opacity={0.92} />
      <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#8a8782" strokeWidth={0.6} strokeDasharray="3 3" />
      {moves
        .filter((m) => KEY_KINDS.includes(m.classification))
        .map((m) => (
          <circle key={m.ply} cx={x(m.ply)} cy={y(whiteWin[m.ply] ?? 50)} r={2.6} fill={CLASSIFICATION_COLOR[m.classification]} stroke="#262421" strokeWidth={0.6} />
        ))}
      <line x1={x(current)} x2={x(current)} y1={0} y2={H} stroke="#81b64c" strokeWidth={1.4} />
    </svg>
  );
}
