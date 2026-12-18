import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '@/lib/contrast';

// Reads the real design tokens from theme.css and checks WCAG AA (4.5:1) for the text pairs the UI uses,
// in every look and mode. If a token is changed to something unreadable, this fails.
const css = readFileSync('src/styles/theme.css', 'utf8');

function tokens(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/(--color-[a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) out[m[1]!] = m[2]!;
  return out;
}
const theme = tokens(css.slice(css.indexOf('@theme'), css.indexOf('/* ---------- Looks')));
const overrides: Record<string, Record<string, string>> = {};
for (const m of css.matchAll(/:root\[data-look='(\w+)'\]\[data-mode='(\w+)'\]\s*\{([^}]*)\}/g)) overrides[`${m[1]}-${m[2]}`] = tokens(m[3]!);

const LOOKS = ['midnight', 'paper', 'minimal'];
const MODES = ['dark', 'light'];
const pal = (look: string, mode: string) => ({ ...theme, ...(overrides[`${look}-${mode}`] ?? {}) });

// [text token, background token, what it is]
const PAIRS: [string, string, string][] = [
  ['--color-ink', '--color-bg', 'body text on the page'],
  ['--color-ink', '--color-panel', 'text on cards'],
  ['--color-ink', '--color-panel-2', 'text on inset cards'],
  ['--color-ink', '--color-raise', 'text on raised controls'],
  ['--color-muted', '--color-bg', 'secondary text on the page'],
  ['--color-muted', '--color-panel', 'secondary text on cards'],
  ['--color-muted', '--color-panel-2', 'secondary text on inset cards'],
  ['--color-accent-ink', '--color-accent', 'button text'],
  ['--color-accent-text', '--color-panel', 'accent-colored text on cards'],
  ['--color-accent-text', '--color-bg', 'accent-colored text on the page'],
  ['--color-danger-text', '--color-panel', 'error text'],
  ['--color-warn', '--color-panel', 'warning text'],
  ['--color-info', '--color-panel', 'info text'],
  ['--color-tag-aggressive-ink', '--color-tag-aggressive', 'tag: aggressive'],
  ['--color-tag-solid-ink', '--color-tag-solid', 'tag: solid'],
  ['--color-tag-trappy-ink', '--color-tag-trappy', 'tag: trappy'],
  ['--color-tag-positional-ink', '--color-tag-positional', 'tag: positional'],
  ['--color-clock-on-ink', '--color-clock-on', 'running clock'],
  ['--color-eval-white-ink', '--color-eval-white', 'eval label on the white part'],
  ['--color-eval-black-ink', '--color-eval-black', 'eval label on the black part'],
];

describe('theme tokens meet WCAG AA text contrast in every look and mode', () => {
  it('found all six palettes', () => {
    for (const l of LOOKS) for (const m of MODES) expect(Object.keys(pal(l, m)).length).toBeGreaterThan(20);
  });
  for (const look of LOOKS)
    for (const mode of MODES)
      for (const [fg, bg, what] of PAIRS)
        it(`${look} ${mode}: ${what}`, () => {
          const p = pal(look, mode);
          expect(contrastRatio(p[fg]!, p[bg]!)).toBeGreaterThanOrEqual(4.5);
        });
});
