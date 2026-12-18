import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { clearLichessToken, DEFAULT_SPEEDS, explorer, getBand, getLichessToken, RATING_BANDS, setLichessToken } from '@/lib/explorer';
import { unavailableMessage } from '@/lib/explorer/messages';
import { useSettings } from '@/stores/settingsStore';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Your own Lichess token (kept in this browser only) and the rating range used for move percentages. */
export function ExplorerSettings() {
  const band = useSettings((s) => s.explorerBand);
  const set = useSettings((s) => s.set);
  const [saved, setSaved] = useState(() => getLichessToken() !== null);
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const save = () => {
    if (!setLichessToken(draft)) {
      setNote({ ok: false, text: 'That does not look like a token. Paste it exactly as Lichess showed it.' });
      return;
    }
    setDraft('');
    setSaved(true);
    setNote({ ok: true, text: 'Token saved in this browser. Press “Test connection” to check it.' });
  };
  const remove = () => {
    clearLichessToken();
    setSaved(false);
    setNote({ ok: true, text: 'Token removed from this browser.' });
  };
  const test = async () => {
    setBusy(true);
    setNote(null);
    const o = await explorer.get({ fen: START_FEN, ratings: getBand(band).ratings, speeds: DEFAULT_SPEEDS }, { refresh: true });
    setBusy(false);
    if (o.status === 'ok') setNote({ ok: true, text: `Connected. ${o.data.total.toLocaleString()} games found at the start position for this rating range.` });
    else setNote({ ok: false, text: unavailableMessage(o) });
  };

  return (
    <section className="rounded-card bg-panel p-6 shadow-card desk:col-span-2" aria-label="Lichess explorer" data-testid="explorer-settings">
      <h2 className="mb-1 text-lg font-bold">Lichess explorer</h2>
      <p className="mb-4 text-sm text-muted">
        Move percentages for any position come from real Lichess games. Lichess asks for a free token to use that data. It needs no permissions, and it stays in this
        browser: it is never saved in the project or sent anywhere except to Lichess.{' '}
        <a href="https://lichess.org/account/oauth/token" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-accent hover:underline">
          Make one here <ExternalLink size={12} aria-hidden="true" />
        </a>
        . Leave every permission box unticked.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {saved ? (
          <span className="rounded-control bg-accent/15 px-3 py-2 text-sm font-semibold text-accent" data-testid="token-saved">
            Token saved in this browser
          </span>
        ) : (
          <>
            <label className="min-w-0 flex-1">
              <span className="sr-only">Lichess token</span>
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="lip_…"
                className="w-full rounded-control border border-line bg-panel-2 px-3 py-2.5 font-mono text-sm"
              />
            </label>
            <Button variant="primary" onClick={save} disabled={!draft.trim()}>
              Save token
            </Button>
          </>
        )}
        {saved && (
          <>
            <Button onClick={test} disabled={busy}>
              {busy ? 'Testing…' : 'Test connection'}
            </Button>
            <Button variant="ghost" onClick={remove}>
              Remove token
            </Button>
          </>
        )}
      </div>
      {note && (
        <p role="status" data-testid="token-note" className={`mt-3 text-sm ${note.ok ? 'text-accent' : 'text-danger-text'}`}>
          {note.text}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div>
          <div className="font-semibold">Rating range for percentages</div>
          <div className="text-sm text-muted">Pick the level you play at, so the numbers match the players you meet.</div>
        </div>
        <label>
          <span className="sr-only">Rating range</span>
          <select
            value={band}
            onChange={(e) => set('explorerBand', e.target.value)}
            className="rounded-control border border-line bg-panel-2 px-3 py-2.5 text-sm"
          >
            {RATING_BANDS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label} ({b.range})
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
