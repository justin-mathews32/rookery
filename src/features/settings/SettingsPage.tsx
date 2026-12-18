import type { ReactNode } from 'react';
import { Board } from '@/components/board/Board';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { Toggle } from '@/components/ui/Toggle';
import { ExplorerSettings } from './ExplorerSettings';
import { playSound } from '@/audio/sounds';
import { BOARD_THEMES, PIECE_SETS, pieceUrl } from '@/lib/themes';
import { useSettings } from '@/stores/settingsStore';

const PREVIEW_FEN = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5';

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-4 last:border-0">
      <div>
        <div className="font-semibold">{title}</div>
        {hint && <div className="text-sm text-muted">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

export function SettingsPage() {
  const s = useSettings();
  return (
    <div className="mx-auto grid max-w-5xl gap-6 p-4 desk:grid-cols-[1fr_340px] desk:p-8">
      <section className="rounded-xl bg-panel p-6 shadow-card">
        <h1 className="mb-2 text-2xl font-extrabold">Settings</h1>

        <Row title="Board theme">
          <div className="flex gap-2" role="radiogroup" aria-label="Board theme">
            {BOARD_THEMES.map((t) => (
              <button
                key={t.id}
                role="radio"
                aria-checked={s.boardTheme === t.id}
                aria-label={t.label}
                title={t.label}
                onClick={() => s.set('boardTheme', t.id)}
                className={`h-10 w-10 overflow-hidden rounded-md border-2 ${s.boardTheme === t.id ? 'border-accent' : 'border-transparent'}`}
                style={{ background: `linear-gradient(135deg, ${t.light} 50%, ${t.dark} 50%)` }}
              />
            ))}
          </div>
        </Row>

        <Row title="Piece set" hint="All sets are openly licensed; credits are in the README.">
          <div className="flex gap-2" role="radiogroup" aria-label="Piece set">
            {PIECE_SETS.map((p) => (
              <button
                key={p.id}
                role="radio"
                aria-checked={s.pieceSet === p.id}
                aria-label={p.label}
                title={`${p.label} — ${p.credit}`}
                onClick={() => s.set('pieceSet', p.id)}
                className={`h-12 w-12 rounded-md border-2 bg-raise bg-contain bg-center bg-no-repeat ${s.pieceSet === p.id ? 'border-accent' : 'border-transparent'}`}
                style={{ backgroundImage: `url(${pieceUrl(p.id, 'wN')})` }}
              />
            ))}
          </div>
        </Row>

        <Row title="Piece animation">
          <Segmented
            label="Animation speed"
            value={s.animationMs}
            onChange={(v) => s.set('animationMs', v)}
            options={[
              { value: 0, label: 'Off' },
              { value: 100, label: 'Fast' },
              { value: 180, label: 'Normal' },
              { value: 320, label: 'Slow' },
            ]}
          />
        </Row>

        <Row title="Sound effects">
          <div className="flex items-center gap-3">
            {s.sound && (
              <Button size="sm" variant="ghost" onClick={() => void playSound('capture')}>
                Test
              </Button>
            )}
            <Toggle label="Sound effects" checked={s.sound} onChange={(v) => s.set('sound', v)} />
          </div>
        </Row>
        <Row title="Volume">
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={s.volume}
            aria-label="Volume"
            onChange={(e) => s.set('volume', Number(e.target.value))}
            className="w-40 accent-[#81b64c]"
          />
        </Row>
        <Row title="Evaluation bar" hint="Show the engine evaluation beside the board.">
          <Toggle label="Show evaluation bar" checked={s.showEvalBar} onChange={(v) => s.set('showEvalBar', v)} />
        </Row>
        <Row title="Board coordinates">
          <Toggle label="Show coordinates" checked={s.showCoordinates} onChange={(v) => s.set('showCoordinates', v)} />
        </Row>
        <Row title="Piece pictures in moves" hint="Show a small knight or bishop instead of the letter N or B in move lists.">
          <Toggle label="Figurine notation" checked={s.figurine} onChange={(v) => s.set('figurine', v)} />
        </Row>
        <Row title="Engine lines" hint="Show the engine's top lines in the analysis panel.">
          <Toggle label="Show engine lines" checked={s.showEngineLines} onChange={(v) => s.set('showEngineLines', v)} />
        </Row>
        <Row title="Number of lines" hint="More lines show more candidate moves but use more CPU.">
          <Segmented
            label="Number of lines"
            value={s.multiPv}
            onChange={(v) => s.set('multiPv', v)}
            options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }))}
          />
        </Row>
        <Row title="Analysis depth" hint="Deeper is stronger but slower. 18 is a good balance.">
          <Segmented
            label="Analysis depth"
            value={s.analysisDepth}
            onChange={(v) => s.set('analysisDepth', v)}
            options={[12, 16, 18, 22].map((n) => ({ value: n, label: String(n) }))}
          />
        </Row>
        <Row title="Best-move arrow" hint="Draw the engine's top move on the board in Analysis.">
          <Toggle label="Show best-move arrow" checked={s.showBestArrow} onChange={(v) => s.set('showBestArrow', v)} />
        </Row>

        <div className="pt-4">
          <Button variant="ghost" onClick={s.reset}>
            Reset to defaults
          </Button>
        </div>
      </section>

      <ExplorerSettings />

      <section className="rounded-xl bg-panel p-6 shadow-card desk:col-span-2" aria-label="Credits and licenses" data-testid="credits">
        <h2 className="mb-2 text-lg font-bold">Credits and licenses</h2>
        <p className="mb-3 text-sm text-muted">
          Rookery is free software under the GNU GPL v3 or later. Because it bundles the Stockfish engine (GPLv3), anyone you give or host a copy for is entitled to the source code, which is this project.
        </p>
        <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          <li><b>Stockfish 19</b> via stockfish.js (nmrugg) — GPLv3</li>
          <li><b>Chessground</b> (Lichess) — GPL-3.0+</li>
          <li><b>Opening names</b> lichess-org/chess-openings — CC0</li>
          <li><b>chess.js</b> — BSD-2-Clause</li>
          <li><b>Piece sets</b> cburnett (GPLv2+), merida (GPLv2+), chessnut (Apache 2.0), rhosgfx (CC0)</li>
          <li><b>Sounds</b> synthesized for this project — CC0</li>
          <li><b>Icons</b> Lucide — ISC</li>
          <li><b>Videos</b> by GothamChess, embedded from YouTube on request</li>
        </ul>
      </section>

      <aside className="h-fit rounded-xl bg-panel p-4 shadow-card">
        <h2 className="mb-3 font-bold">Preview</h2>
        <Board fen={PREVIEW_FEN} orientation="white" turn="white" movable="none" lastMove={['f3', 'c3']} />
      </aside>
    </div>
  );
}
