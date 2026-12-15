// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { VideoCard } from '@/components/video/VideoCard';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const video = { id: 'FIXTUREAAA1', title: 'Fixture video title', publishedAt: '2024-01-01T00:00:00Z', thumbnail: 'https://example.invalid/t.jpg' };
let host: HTMLDivElement | null = null;

afterEach(() => {
  host?.remove();
  host = null;
});

function mount(v = video) {
  host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(createElement(VideoCard, { video: v })));
  return host;
}

describe('VideoCard', () => {
  it('shows a thumbnail and an Open on YouTube link, with no player loaded yet', () => {
    const h = mount();
    expect(h.querySelector('iframe')).toBeNull();
    expect(h.querySelector('img')?.getAttribute('src')).toBe(video.thumbnail);
    const link = h.querySelector('a');
    expect(link?.getAttribute('href')).toBe('https://www.youtube.com/watch?v=FIXTUREAAA1');
    expect(link?.textContent).toContain('Open on YouTube');
    expect(h.textContent).toContain('Fixture video title');
  });

  it('loads the privacy-enhanced player only after a click', () => {
    const h = mount();
    const btn = h.querySelector('button')!;
    expect(btn.getAttribute('aria-label')).toContain('Play video');
    act(() => btn.click());
    const iframe = h.querySelector('iframe')!;
    expect(iframe.getAttribute('src')).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/FIXTUREAAA1\?/);
    expect(iframe.getAttribute('title')).toBe('Fixture video title');
  });

  it('renders nothing for a malformed id, so a bad override cannot create an embed', () => {
    const h = mount({ ...video, id: 'bad id"><x' });
    expect(h.innerHTML).toBe('');
  });
});
