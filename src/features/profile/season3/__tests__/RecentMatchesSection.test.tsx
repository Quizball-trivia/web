import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import type { ProfileRecentMatch } from "../../ProfileWeb";
import { RecentMatchesSection } from "../sections";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn(), t: (key: string, p?: Record<string, unknown>) => (p ? `${key}:${JSON.stringify(p)}` : key) }),
}));
vi.mock("@/features/play-redesign/v2/ArtPanel", () => ({ ArtPanel: () => null }));
vi.mock("@/features/leaderboard/components/GameSelector", () => ({ useGameName: () => (slug: string) => `game:${slug}`, playHref: () => null }));
vi.mock("@/lib/auth/useIsGuest", () => ({ useIsGuest: () => false }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const row = (over: Partial<ProfileRecentMatch>): ProfileRecentMatch => ({
  id: "m",
  game: "match",
  mode: "ranked",
  competition: "ranked",
  result: "Loss",
  time: "8m ago",
  rpDelta: null,
  apDelta: null,
  placement: null,
  playerCount: 2,
  opponent: "Rival Inventado",
  opponentId: null,
  opponentIsAi: false,
  opponentAvatarUrl: null,
  opponentAvatarCustomization: null,
  opponentTier: null,
  scoreFormatted: { score: "0-0", suffix: null, badge: null, badgeI18nKey: null, badgeVariant: null },
  ...over,
});

describe("RecentMatchesSection per game", () => {
  it("labels each row with its own game, its kind of match and its own score or place", () => {
    render(
      <RecentMatchesSection
        isSelf
        loading={false}
        error={null}
        matches={[
          row({ id: "a", game: "auction", mode: "friendly", competition: "auction", placement: 3, playerCount: 4, apDelta: 15 }),
          row({ id: "t", game: "mini-football-grid", competition: "ranked", rpDelta: -12, scoreFormatted: { score: "0-2", suffix: null, badge: null, badgeI18nKey: null, badgeVariant: null } }),
          row({ id: "k", game: "match", competition: "ranked", result: "Win", rpDelta: 21, scoreFormatted: { score: "2-2", suffix: "(P 3-1)", badge: null, badgeI18nKey: null, badgeVariant: null } }),
        ]}
      />,
    );
    const rows = Array.from(document.querySelectorAll("[data-profile-match]"));
    expect(rows).toHaveLength(3);
    const [auction, grid, kickOff] = rows;

    expect(auction.querySelector("[data-profile-match-game]")?.textContent).toBe("game:auction · 8m ago");
    expect(auction.querySelector("[data-profile-match-score]")?.textContent).toBe("#3");
    expect(auction.querySelector("[data-profile-match-delta]")?.textContent).toBe('auction2.auctionPoints:{"count":15}');

    expect(grid.querySelector("[data-profile-match-game]")?.textContent).toBe("game:mini-football-grid · profileScreen.modeRanked · 8m ago");
    expect(grid.querySelector("[data-profile-match-score]")?.textContent).toBe("0-2");
    expect(grid.querySelector("[data-profile-match-delta]")?.textContent).toBe("-12");

    expect(kickOff.querySelector("[data-profile-match-game]")?.textContent).toBe("game:match · profileScreen.modeRanked · 8m ago");
    expect(kickOff.querySelector("[data-profile-match-score]")?.textContent).toBe("2-2(P 3-1)");
    expect(kickOff.querySelector("[data-profile-match-delta]")?.textContent).toBe("+21");
  });

  it("shows a placement match's RP too", () => {
    render(<RecentMatchesSection isSelf loading={false} error={null} matches={[row({ competition: "placement", rpDelta: 30 })]} />);
    expect(document.querySelector("[data-profile-match-delta]")?.textContent).toBe("+30");
  });
});
