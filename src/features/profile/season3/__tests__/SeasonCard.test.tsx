import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { RanksSection, SeasonCard } from "../sections";
import { profileRanks } from "../rankRows";
import { seasonGames } from "../seasonGames";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn(), t: (key: string, p?: Record<string, unknown>) => (p ? `${key}:${JSON.stringify(p)}` : key) }),
}));
vi.mock("@/features/play-redesign/v2/ArtPanel", () => ({ ArtPanel: () => null }));
vi.mock("@/features/leaderboard/components/GameSelector", () => ({ useGameName: () => (slug: string) => `game:${slug}`, playHref: () => "/play" }));
vi.mock("@/lib/auth/useIsGuest", () => ({ useIsGuest: () => false }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const record = { gamesPlayed: 14, wins: 10, draws: 1, losses: 3, winRate: 71 };
const season = seasonGames(
  { rp: 2300, tier: "Starting11", placementStatus: "placed", placementPlayed: 3, placementRequired: 3, placementWins: 2, currentWinStreak: 0, lastRankedMatchAt: null },
  { rank: 10, total: 9101 },
  { ticTacToe: { rank: 40, total: 9202, points: 120 }, auction: { rank: 30, total: 9303, points: 900 } },
  record,
);
const past = [{ id: "s2", number: 2, tier: "Rotation" }, { id: "s1", number: 1, tier: null }];

describe("SeasonCard: one game at a time", () => {
  it("switches between the games held; each shows only its own data", () => {
    render(<SeasonCard seasonNumber={3} season={season} past={past} />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.getAttribute("data-season-game"))).toEqual(["match", "mini-football-grid", "auction"]);
    // Opens on the best place relative to its board: Quiz Match #10.
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByText("#10")).toBeTruthy();
    expect(within(panel).getByText('profileS3.seasonRanked')).toBeTruthy();
    expect(within(panel).getByText("14")).toBeTruthy();
    expect(within(panel).getByText('profileS3.pastSeasonsOf:{"game":"game:match"}')).toBeTruthy();

    expect(panel).toHaveAttribute("aria-labelledby", tabs[0].id);

    fireEvent.click(tabs[2]);
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");
    const auction = screen.getByRole("tabpanel");
    expect(within(auction).getByText("#30")).toBeTruthy();
    expect(within(auction).getByText("900")).toBeTruthy();
    // No match record or season history exists for the boards: none shown.
    expect(within(auction).queryByText("profileS3.seasonRanked")).toBeNull();
    expect(auction.querySelector("[data-season-past]")).toBeNull();
    expect(auction.querySelector("[data-season-leaderboard]")?.getAttribute("href")).toBe("/leaderboard?game=auction");
    // All-time points: said so, not passed off as this season's.
    expect(within(auction).getByText("profileS3.allTimeBoard")).toBeTruthy();
  });

  it("never shows a board's player count (owner: totals hidden)", () => {
    const { container } = render(<SeasonCard seasonNumber={3} season={season} past={past} />);
    for (const tab of screen.getAllByRole("tab")) {
      fireEvent.click(tab);
      expect(container.textContent).not.toMatch(/9101|9202|9303|9,101|9,202|9,303/);
    }
  });

  it("Kick Off record not loaded: a dash, not zero matches", () => {
    render(<SeasonCard seasonNumber={3} season={seasonGames(null, null, null, null)} past={[]} />);
    expect(screen.getByText("–")).toBeTruthy();
    expect(screen.queryByText("0")).toBeNull();
  });

  it("arrow keys move between games", () => {
    render(<SeasonCard seasonNumber={3} season={season} past={[]} />);
    const tabs = screen.getAllByRole("tab");
    fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(tabs[2]);
  });

  it("a single game: no switcher, the game is named", () => {
    render(<SeasonCard seasonNumber={3} season={seasonGames(null, null, null, null)} past={[]} />);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.getByText("game:match")).toBeTruthy();
    expect(screen.getByText("profileScreen.unranked")).toBeTruthy();
  });
});

describe("profile ranks", () => {
  it("keeps confirmed scores and offers a retry instead of calling unavailable ranks unplayed", () => {
    const ranks = profileRanks(null, null, { auction: { rank: 5, points: 505, total: 20 }, ticTacToe: null });
    const retry = vi.fn();
    const { container } = render(<RanksSection {...ranks} isSelf retryRank={retry} />);
    expect(screen.getByText("#5")).toBeTruthy();
    expect(container.querySelector("[data-profile-unranked]")).toBeNull();
    fireEvent.click(screen.getByText("profileCollection.collection.retry"));
    expect(retry).toHaveBeenCalledOnce();
  });

  it.each([true, false])("shows the three games once and limits Play links to the owner (self=%s)", (isSelf) => {
    const ranks = profileRanks(null, null, { auction: { rank: 5, points: 505, total: 20 }, ticTacToe: null });
    const { container } = render(<RanksSection {...ranks} isSelf={isSelf} />);
    expect(screen.getAllByText(/^game:/).map((el) => el.textContent)).toEqual([
      "game:auction", "game:match", "game:mini-football-grid",
    ]);
    expect(screen.getByText("#5")).toBeTruthy();
    expect(container.querySelectorAll("[data-profile-play-cta]")).toHaveLength(isSelf ? 2 : 0);
    expect(screen.queryByText("leaderboard.soonTitle")).toBeNull();
  });

  it("hides the unranked section once every game has a row", () => {
    const { container } = render(<RanksSection isSelf rows={[
      { kind: "placement", slug: "match", played: 2, required: 3 },
      { kind: "points", slug: "auction", rank: 1, points: 505 },
      { kind: "points", slug: "mini-football-grid", rank: 3, points: 100 },
    ]} rankedCount={2} unranked={[]} />);
    expect(container.querySelector("[data-profile-unranked]")).toBeNull();
    expect(screen.getAllByText(/^game:/)).toHaveLength(3);
  });
});
