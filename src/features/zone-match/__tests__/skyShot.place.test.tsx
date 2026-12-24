import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SkyShot } from '../ZoneMatchSkyShot';

const result = { answer: 10, guesses: { player: 2019, opponent: 35 }, diffs: { player: 2009, opponent: 25 }, winner: 'opponent', reason: 'closer' } as never;
const shot = (foot: number) => <SkyShot result={result} precision={0} unit="" opponentName="Rival" top={90} foot={foot} />;
const flag = async () => {
  const at = () => document.querySelector<HTMLElement>('[data-zm-sky-answer]');
  await waitFor(() => expect(at()).not.toBeNull());
  return at()!;
};

/** The players' cut-outs, as the 3D view places them (centre x and foot y). */
function figures(places: Array<{ side: string; x: number; foot: number }>) {
  for (const { side, x, foot } of places) {
    const el = document.createElement('div');
    el.dataset.zmCutout = side;
    el.getBoundingClientRect = () => new DOMRect(x - 80, foot - 200, 160, 200);
    document.body.appendChild(el);
  }
}

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('the number reveal on screen', () => {
  it.each([['players low on the pitch', window.innerHeight - 20], ['no players drawn', null]])('stays above the result box: %s', async (_, foot) => {
    if (foot !== null) figures([{ side: 'player', x: 400, foot }, { side: 'opponent', x: 600, foot }]);
    render(shot(200));
    expect(parseFloat((await flag()).style.top)).toBeLessThanOrEqual(window.innerHeight - 200);
  });

  it.each([[375, 178], [320, 228]])('stays above the box on a phone held sideways too (%i px high)', async (screenHeight, foot) => {
    const height = window.innerHeight;
    window.innerHeight = screenHeight;
    try {
      render(shot(foot));
      expect(parseFloat((await flag()).style.top)).toBeLessThanOrEqual(screenHeight - foot);
    } finally {
      window.innerHeight = height;
    }
  });

  it('does not launch from a corner before the players are placed', async () => {
    figures([{ side: 'player', x: 80, foot: 200 }, { side: 'opponent', x: 80, foot: 200 }]);
    render(shot(0));
    expect(parseFloat((await flag()).style.left)).toBe(window.innerWidth / 2);
  });

  // A translate class and a translate in the inline transform add up (Tailwind 4): the label lands half its size away.
  it('moves no label twice', async () => {
    const { container } = render(shot(0));
    await waitFor(() => expect(container.querySelector('[data-zm-sky-verdict]')).not.toBeNull(), { timeout: 6_000 });
    const twice = [...container.querySelectorAll<HTMLElement>('[style*="translate"]')].filter((el) => /-translate-[xy]-/.test(el.className));
    expect(twice).toEqual([]);
  }, 8_000);

  it('a long name stays on a phone screen: the banner may wrap, the tag shortens the name and never the number', async () => {
    const width = window.innerWidth;
    window.innerWidth = 390;
    figures([{ side: 'player', x: 107, foot: 540 }, { side: 'opponent', x: 283, foot: 540 }]);
    try {
      const { container } = render(<SkyShot result={result} precision={0} unit="" opponentName="Wandering Playmaker 6722" top={90} />);
      await waitFor(() => expect(container.querySelector('[data-zm-sky-verdict]')).not.toBeNull(), { timeout: 6_000 });
      const banner = container.querySelector<HTMLElement>('[data-zm-sky-verdict]')!;
      expect(banner.className).not.toContain('whitespace-nowrap');
      expect(banner.className).toContain('max-w-[calc(100vw-24px)]');
      expect(banner.style.left).toBe('50%');
      const tag = container.querySelector<HTMLElement>('[data-zm-sky-ball="opponent"] [data-zm-sky-name]')!;
      expect(tag.className).toContain('truncate');
      // Arabic pages: a Latin name is cut at its end, not at its start.
      expect(tag.dir).toBe('auto');
      expect(banner.firstElementChild!.className).toContain('[overflow-wrap:anywhere]');
      const from = parseFloat(tag.parentElement!.style.left);
      expect(from + parseFloat(tag.style.maxWidth) + 24).toBeLessThanOrEqual(390 - 8);
    } finally {
      window.innerWidth = width;
    }
  }, 8_000);
});
