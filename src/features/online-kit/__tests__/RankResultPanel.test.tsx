import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RankResultPanel } from '../RankResultPanel';
import { onlineCopy } from '../copy';
import type { RankResultPayload } from '@/lib/realtime/socket.types';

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


function panel(fields: Partial<RankResultPayload>, animateRank = true) {
  const result: RankResultPayload = { source: "zone", game: "zone", matchId: "test", state: "settled", ...fields };
  return render(<RankResultPanel result={result} animateRank={animateRank} locale="en" returnTo="/ranked2" />).container;
}

describe("Kick Off rank reveal", () => {
  it("shows no rank or placement for an unrated game", () => {
    expect(panel({ state: "unrated", placement: { played: 1, needed: 3 }, tier: "Legend" })).toBeEmptyDOMElement();
  });

  it("keeps the placement counter until a rank is awarded", () => {
    const el = panel({ placed: false, placement: { played: 2, needed: 3 } });
    expect(el.textContent).toContain("Placement match 2 of 3");
    expect(el.querySelector("[data-rank-tier]")).toBeNull();
  });

  it("transitions from the completed tracker to the first badge", () => {
    const el = panel({ placed: true, placement: { played: 3, needed: 3 }, tier: "Legend", rp: 6850 });
    expect(el.textContent).toContain("Placement match 3 of 3");
    expect(el.querySelector("[data-rank-tier]")?.textContent).toBe("Legend");
  });

  it.each([
    ["Legend", "World-Class", -14, 6792],
    ["World-Class", "Legend", 18, 6810],
  ] as const)("reveals the new tier from %s to %s", (previousTier, tier, deltaRp, rp) => {
    const fields = { placed: true, previousTier, tier, deltaRp, rp };
    const el = panel(fields);
    expect(el.textContent).toContain(previousTier);
    expect(el.querySelector("[data-rank-tier]")?.textContent).toBe(tier);
    expect(el.querySelector("[data-rank-delta]")?.getAttribute("data-rank-delta")).toBe(String(deltaRp));
    expect(panel(fields, false).textContent).not.toContain(previousTier);
  });
});
