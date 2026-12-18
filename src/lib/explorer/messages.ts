import type { ExplorerOutcome } from './types';

/** Plain-language text for a lookup that did not produce numbers. Empty for 'ok' and 'cancelled'. */
export function unavailableMessage(o: ExplorerOutcome, now = Date.now()): string {
  switch (o.status) {
    case 'no-token':
      return 'Add your Lichess token in Settings to see how often real players choose each move.';
    case 'unauthorized':
      return 'Lichess did not accept your token. Check it in Settings, or make a new one.';
    case 'rate-limited': {
      const s = Math.max(1, Math.ceil((o.retryAt - now) / 1000));
      return `Lichess asked us to slow down. Move percentages will be back in about ${s} second${s === 1 ? '' : 's'}.`;
    }
    case 'offline':
      return `Could not reach Lichess (${o.message}). Positions you have already looked at still work.`;
    case 'error':
      return o.message;
    default:
      return '';
  }
}
