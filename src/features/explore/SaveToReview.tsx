import { Bookmark, BookmarkCheck, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import type { SavedPosition } from '@/lib/explore/saved';

/** Offers to keep the position on the board for review: Drill will ask for the best move here later. */
export function SaveToReview({
  side,
  canSave,
  saved,
  onSave,
  onRemove,
}: {
  /** The side to move, i.e. the side you would play when reviewing. */
  side: 'white' | 'black';
  canSave: boolean;
  saved: SavedPosition | null;
  onSave: () => void;
  onRemove: () => void;
}) {
  return (
    <section
      aria-label="Review this position later"
      data-testid="save-to-review"
      className="mx-3 mb-3 rounded-card bg-panel-2 p-3 text-sm"
    >
      {saved ? (
        <div className="flex flex-wrap items-center gap-2">
          <BookmarkCheck size={18} className="text-accent" aria-hidden="true" />
          <span className="min-w-0 flex-1" data-testid="saved-note">
            Saved for review. You will be asked to find a good move for{' '}
            {saved.side === 'white' ? 'White' : 'Black'}; {saved.answers.length} move
            {saved.answers.length === 1 ? ' counts' : 's count'} as correct.{' '}
            <Link to="/drill" className="font-semibold text-accent hover:underline">
              Open Drill
            </Link>
          </span>
          <Button size="sm" variant="ghost" onClick={onRemove}>
            <Trash2 size={14} /> Remove
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 flex-1 text-muted">
            Want to practice this position? Review mode will ask you to find the best move for{' '}
            {side === 'white' ? 'White' : 'Black'} here.
          </span>
          <Button
            size="sm"
            variant="primary"
            disabled={!canSave}
            onClick={onSave}
            data-testid="save-position"
          >
            <Bookmark size={14} /> Add to review
          </Button>
        </div>
      )}
    </section>
  );
}
