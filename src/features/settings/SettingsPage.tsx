import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { Toggle } from '@/components/ui/Toggle';
import { AppearanceSettings } from './AppearanceSettings';
import { ExplorerSettings } from './ExplorerSettings';
import { playSound } from '@/audio/sounds';
import { useSettings } from '@/stores/settingsStore';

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
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 desk:p-8">
      <h1 className="text-2xl font-extrabold">Settings</h1>

      <AppearanceSettings />

      <section className="rounded-card bg-panel p-5 shadow-card desk:p-6" aria-label="Sound and analysis">
        <h2 className="mb-1 text-xl font-extrabold">Sound and analysis</h2>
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
            className="w-40 accent-accent"
          />
        </Row>
        <Row title="Evaluation bar" hint="Show the engine evaluation beside the board.">
          <Toggle
            label="Show evaluation bar"
            checked={s.showEvalBar}
            onChange={(v) => s.set('showEvalBar', v)}
          />
        </Row>
        <Row title="Engine lines" hint="Show the engine's top lines in the analysis panel.">
          <Toggle
            label="Show engine lines"
            checked={s.showEngineLines}
            onChange={(v) => s.set('showEngineLines', v)}
          />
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
        <Row
          title="Engine and hint arrows"
          hint="In Analyze, draw the engine's best move and hint arrows on the board. Your own arrows always work."
        >
          <Toggle
            label="Show engine and hint arrows"
            checked={s.analyzeArrows}
            onChange={(v) => s.set('analyzeArrows', v)}
          />
        </Row>

        <div className="pt-4">
          <Button variant="ghost" onClick={s.reset}>
            Reset to defaults
          </Button>
        </div>
      </section>

      <ExplorerSettings />

      <section
        className="rounded-card bg-panel p-6 shadow-card"
        aria-label="Credits and licenses"
        data-testid="credits"
      >
        <h2 className="mb-2 text-lg font-bold">Credits and licenses</h2>
        <p className="mb-3 text-sm text-muted">
          Rookery is free software under the GNU GPL v3 or later. Because it bundles the Stockfish engine
          (GPLv3), anyone you give or host a copy for is entitled to the source code, which is this project.
        </p>
        <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          <li>
            <b>Stockfish 19</b> via stockfish.js (nmrugg) — GPLv3
          </li>
          <li>
            <b>Chessground</b> (Lichess) — GPL-3.0+
          </li>
          <li>
            <b>Opening names</b> lichess-org/chess-openings — CC0
          </li>
          <li>
            <b>chess.js</b> — BSD-2-Clause
          </li>
          <li>
            <b>Piece sets</b> cburnett, merida (GPLv2+); chessnut (Apache 2.0); rhosgfx (CC0); mpchess
            (GPLv3+); firi, kiwen-suwi (CC BY 4.0); pirouetti, letter, pixel (AGPLv3+); shapes (CC BY-SA 4.0);
            fantasy, spatial, celtic (MIT). Taken from the Lichess repository; authors are named when you
            hover a set.
          </li>
          <li>
            <b>Sounds</b> synthesized for this project — CC0
          </li>
          <li>
            <b>Fonts</b> Inter, Fraunces and JetBrains Mono (SIL Open Font License 1.1), bundled via
            Fontsource
          </li>
          <li>
            <b>Icons</b> Lucide — ISC
          </li>
          <li>
            <b>Videos</b> by GothamChess, embedded from YouTube on request
          </li>
        </ul>
      </section>
    </div>
  );
}
