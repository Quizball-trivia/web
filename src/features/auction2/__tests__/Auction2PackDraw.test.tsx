import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'en', t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key) }),
}));
vi.mock('@/lib/sounds/useGameSounds', () => ({ useGameSounds: () => ({ playSfx: vi.fn() }) }));
vi.mock('@/lib/preferences/userPreferences', () => ({ useUserPreferences: () => ({ soundEnabled: false }) }));
const options = vi.hoisted(() => ({ data: undefined as undefined | { packs: { slug: string; title: Record<string, string>; cards: number; cover: { name: string; imageUrl: string }[] }[] } }));
vi.mock('@/lib/queries/auctionFriendly.queries', () => ({ useAuctionFriendlyOptions: () => ({ data: options.data }) }));

import { Auction2PackDraw } from '../components/Auction2PackDraw';

const pack = (slug: string, title: string, cards = 300) => ({ slug, title: { en: title }, cards, cover: [{ name: 'A', imageUrl: `https://img/${slug}.webp` }] });
const reelSlugs = () => [...screen.getByTestId('pack-reel').querySelectorAll('[data-pack]')].map((tile) => tile.getAttribute('data-pack'));

describe('the ranked pack draw', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    options.data = { packs: [pack('all-stars', 'All-Stars', 1108), pack('la-liga', 'La Liga', 767), pack('serie-a', 'Serie A', 1021), pack('georgians', 'Georgians', 252)] };
  });
  afterEach(() => { vi.useRealTimers(); });

  it('spins only through the packs the draw was made from, and stops on the one drawn', () => {
    render(<Auction2PackDraw slug="la-liga" title="La Liga" drawKey="m1|la-liga" drawnFrom={['all-stars', 'la-liga', 'serie-a']} />);
    const slugs = reelSlugs();
    expect(new Set(slugs)).toEqual(new Set(['all-stars', 'la-liga', 'serie-a']));
    // A pack kept for another audience, or one that does not exist, is never on the reel.
    expect(slugs).not.toContain('georgians');
    expect(screen.getByRole('status').textContent).toContain('auction2.packDrawing');
    expect(screen.getByTestId('pack-reel').querySelector('[data-won]')).toBeNull();
    act(() => { vi.advanceTimersByTime(3700); });
    const won = screen.getByTestId('pack-reel').querySelectorAll('[data-won]');
    expect(won).toHaveLength(1);
    expect(won[0].getAttribute('data-pack')).toBe('la-liga');
    expect(screen.getByRole('status').textContent).toContain('La Liga');
    // The wrapper is the friendly shelf's: the pack's name and its size are on it.
    expect(won[0].textContent).toContain('La Liga');
    expect(won[0].textContent).toContain('767');
  });

  it('shows the pack without a spin when the server names nothing else it could have been', () => {
    render(<Auction2PackDraw slug="la-liga" title="La Liga" drawKey="m2|la-liga" />);
    expect(reelSlugs()).toEqual(['la-liga']);
    expect(screen.getByTestId('pack-reel').querySelector('[data-won]')?.getAttribute('data-pack')).toBe('la-liga');
    expect(screen.getByRole('status').textContent).toContain('auction2.packLabel');
  });

  it('never shows a pack it cannot name, and does not replay a draw already watched', () => {
    const { unmount } = render(<Auction2PackDraw slug="la-liga" title="La Liga" drawKey="m3|la-liga" drawnFrom={['la-liga', 'serie-a', 'a-pack-newer-than-this-build']} />);
    expect(new Set(reelSlugs())).toEqual(new Set(['la-liga', 'serie-a']));
    act(() => { vi.advanceTimersByTime(3700); });
    unmount();
    render(<Auction2PackDraw slug="la-liga" title="La Liga" drawKey="m3|la-liga" drawnFrom={['la-liga', 'serie-a']} />);
    expect(screen.getByTestId('pack-reel').querySelector('[data-won]')?.getAttribute('data-pack')).toBe('la-liga');
  });
});
