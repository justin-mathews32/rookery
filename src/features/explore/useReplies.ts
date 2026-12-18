import { useEffect, useState } from 'react';
import { loadFrequencies } from '@/data/library';
import { DEFAULT_SPEEDS, explorer, getBand } from '@/lib/explorer';
import { unavailableMessage } from '@/lib/explorer/messages';
import type { ExplorerOutcome } from '@/lib/explorer/types';
import { viewFromBundled, viewFromExplorer, type RepliesView } from '@/lib/explore/replies';

export type RepliesState =
  | { kind: 'loading' }
  | {
      kind: 'ready';
      view: RepliesView;
      /** Why the live numbers are missing when `view` is the bundled data. */ note: string | null;
    }
  | { kind: 'unavailable'; message: string; outcome: ExplorerOutcome['status'] };

/**
 * What real players do from this position, at the chosen rating range. Live answers from the Lichess explorer
 * when it is available; otherwise the popularity data shipped with the site, if it covers the position (and says
 * so); otherwise a message saying why there are no numbers.
 */
export function useReplies(fen: string, bandId: string): RepliesState {
  const [state, setState] = useState<RepliesState>({ kind: 'loading' });
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    const ctl = new AbortController();
    let retry: ReturnType<typeof setTimeout> | undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new position starts a new lookup
    setState({ kind: 'loading' });
    const timer = setTimeout(async () => {
      const band = getBand(bandId);
      const outcome = await explorer.get(
        { fen, ratings: band.ratings, speeds: DEFAULT_SPEEDS },
        { signal: ctl.signal },
      );
      if (ctl.signal.aborted || outcome.status === 'cancelled') return;
      if (outcome.status === 'ok') {
        setState({
          kind: 'ready',
          view: viewFromExplorer(outcome.data, outcome.fromCache, outcome.fetchedAt, fen),
          note: null,
        });
        return;
      }
      const message = unavailableMessage(outcome);
      const bundled = viewFromBundled(fen, await loadFrequencies());
      if (ctl.signal.aborted) return;
      if (bundled) {
        setState({
          kind: 'ready',
          view: bundled,
          note: `${message} Showing the numbers that ship with the site instead: players rated 1000–1399, for positions in your book only.`,
        });
      } else {
        setState({ kind: 'unavailable', message, outcome: outcome.status });
      }
      if (outcome.status === 'rate-limited')
        retry = setTimeout(() => setRetryTick((n) => n + 1), Math.max(1000, outcome.retryAt - Date.now()));
    }, 250);
    return () => {
      ctl.abort();
      clearTimeout(timer);
      if (retry) clearTimeout(retry);
    };
  }, [fen, bandId, retryTick]);

  return state;
}
