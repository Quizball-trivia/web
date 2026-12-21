import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RankResultPanel } from '../RankResultPanel';
import { onlineCopy } from '../copy';

vi.mock('@/hooks/useTierLabel', () => ({ useTierLabel: () => (tier: string) => tier }));
vi.mock('@/features/marketing/public/PublicLinks', () => ({ SignInLink: () => null }));

const settled = { source: 'auction' as const, matchId: 'm', game: 'auction', state: 'settled' as const, result: 'win' as const, placed: false, deltaRp: 12, coins: 0 };

describe('RankResultPanel placement', () => {
  it('says how many matches are left while some are', () => {
    render(<RankResultPanel result={{ ...settled, placement: { played: 2, needed: 3, waiting: 1 } }} locale="en" returnTo="/" />);
    expect(screen.getByText(onlineCopy('en').result.placementLeft(1))).toBeTruthy();
  });

  it('says the rank waits for the other match once all are played, in every language', () => {
    for (const locale of ['en', 'de', 'ar']) {
      const { unmount } = render(<RankResultPanel result={{ ...settled, placement: { played: 3, needed: 3, waiting: 1 } }} locale={locale} returnTo="/" />);
      expect(screen.getByText(onlineCopy(locale).result.placementWaiting)).toBeTruthy();
      unmount();
    }
  });
});
