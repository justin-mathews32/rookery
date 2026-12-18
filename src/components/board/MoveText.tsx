import { pieceUrl, type PieceSetId } from '@/lib/themes';
import { useSettings } from '@/stores/settingsStore';

const PIECE_LETTERS = 'KQRBN';

/**
 * A move in algebraic notation. With figurine notation on (the default) the piece letter is shown as the
 * piece's picture, as on the big chess sites; the letter stays in the text for screen readers and search.
 */
export function MoveText({
  san,
  color,
  className,
}: {
  san: string;
  color: 'white' | 'black';
  className?: string;
}) {
  const figurine = useSettings((s) => s.figurine);
  const set = useSettings((s) => s.pieceSet) as PieceSetId;
  const first = san[0] ?? '';
  if (!figurine || !PIECE_LETTERS.includes(first)) return <span className={className}>{san}</span>;
  // The letter stays in the text (transparent) so copying, search and screen readers still see "Nf3";
  // the piece picture is its background.
  const url = pieceUrl(set, (color === 'white' ? 'w' : 'b') + first);
  return (
    <span className={className}>
      <span
        className="bg-contain bg-center bg-no-repeat px-[0.34em] py-[0.22em] text-transparent"
        style={{ backgroundImage: `url("${url}")` }}
      >
        {first}
      </span>
      {san.slice(1)}
    </span>
  );
}
