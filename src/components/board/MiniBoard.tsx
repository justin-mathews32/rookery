import { useMemo } from 'react';
import { getBoardTheme, pieceUrl, type PieceSetId } from '@/lib/themes';
import { useSettings } from '@/stores/settingsStore';

const FILES = 8;

function parsePlacement(fen: string): { file: number; rank: number; code: string }[] {
  const out: { file: number; rank: number; code: string }[] = [];
  const rows = (fen.split(' ')[0] ?? '').split('/');
  rows.forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else {
        out.push({ file: f, rank: r, code: (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase() });
        f++;
      }
    }
  });
  return out;
}

/** A small static board picture, drawn as SVG. */
export function MiniBoard({ fen, orientation = 'white', className = '' }: { fen: string; orientation?: 'white' | 'black'; className?: string }) {
  const boardTheme = useSettings((s) => s.boardTheme);
  const pieceSet = useSettings((s) => s.pieceSet) as PieceSetId;
  const theme = getBoardTheme(boardTheme);
  const pieces = useMemo(() => parsePlacement(fen), [fen]);
  const flip = orientation === 'black';
  const squares: React.ReactNode[] = [];
  for (let r = 0; r < FILES; r++)
    for (let f = 0; f < FILES; f++)
      if ((r + f) % 2 === 1) squares.push(<rect key={`${r}${f}`} x={f} y={r} width={1} height={1} fill={theme.dark} />);
  return (
    <svg viewBox="0 0 8 8" className={`block h-auto w-full rounded ${className}`} role="img" aria-label="Board position" shapeRendering="crispEdges">
      <rect width={8} height={8} fill={theme.light} />
      {squares}
      {pieces.map((p, i) => (
        <image
          key={i}
          href={pieceUrl(pieceSet, p.code)}
          x={flip ? 7 - p.file : p.file}
          y={flip ? 7 - p.rank : p.rank}
          width={1}
          height={1}
        />
      ))}
    </svg>
  );
}
