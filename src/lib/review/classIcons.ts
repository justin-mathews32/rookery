import type { Classification } from './classify';

/**
 * Icons for the move-quality badges. Text glyphs for the exclamation / question families, and small
 * vector icons for the rest (an open book for Book moves, a checkmark for Good, a thumbs-up for
 * Excellent, a star for Best, a cross for Miss). SVG bodies are drawn in a 24x24 box; the token
 * `COLOR` is replaced with whatever colour reads best on the badge.
 */
export type ClassIcon = { kind: 'text'; text: string } | { kind: 'svg'; body: string };

const stroke = (inner: string, width = 2.6) =>
  `<g fill="none" stroke="COLOR" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;

export const CLASS_ICONS: Record<Classification, ClassIcon> = {
  brilliant: { kind: 'text', text: '!!' },
  great: { kind: 'text', text: '!' },
  best: {
    kind: 'svg',
    body: '<path fill="COLOR" d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.05 1.1-6.5-4.7-4.6 6.5-.95z"/>',
  },
  excellent: {
    kind: 'svg',
    body: stroke(
      '<path d="M7 10v11"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z" transform="translate(0.4 0) scale(0.97)"/>',
      2.2,
    ),
  },
  good: { kind: 'svg', body: stroke('<path d="M4.8 12.6l5 5 9.6-10.6"/>', 3.2) },
  book: {
    kind: 'svg',
    body:
      '<path fill="COLOR" d="M11.2 6.7C9.6 5.3 7.3 4.7 3.8 4.7v12.9c3.4 0 5.7.6 7.4 2z"/>' +
      '<path fill="COLOR" d="M12.8 6.7c1.6-1.4 3.9-2 7.4-2v12.9c-3.4 0-5.7.6-7.4 2z"/>',
  },
  inaccuracy: { kind: 'text', text: '?!' },
  mistake: { kind: 'text', text: '?' },
  miss: { kind: 'svg', body: stroke('<path d="M7 7l10 10M17 7L7 17"/>', 3.2) },
  blunder: { kind: 'text', text: '??' },
};

/** SVG markup for an icon's body, in the given colour (empty string for text icons). */
export function iconBody(c: Classification, color: string): string {
  const icon = CLASS_ICONS[c];
  return icon.kind === 'svg' ? icon.body.replaceAll('COLOR', color) : '';
}
