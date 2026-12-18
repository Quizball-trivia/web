import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { PlayerStats } from "@/types/game";
import { AppShellProfileMenu } from "../app-shell/AppShellProfileMenu";

const board = vi.hoisted(() => ({
  failed: false, games: null as string[] | null,
  entry: null as { id: string; rankPoints: number; tier: string } | null,
}));
vi.mock("@/lib/config", async (original) => ({
  ...await original<typeof import("@/lib/config")>(), SEASON_3_ENABLED: true,
}));
vi.mock("@/features/leaderboard/rankLayerBoards", () => ({
  useRankDiscovery: () => ({ games: board.games, retry: board.failed ? vi.fn() : undefined }),
  useRankLayerBoardRank: () => ({ data: board.entry ? { entry: board.entry } : null }),
}));
vi.mock("@/lib/queries/ranked.queries", () => ({
  useRankedProfile: () => ({ data: { rp: 1014, tier: "Bench" } }),
}));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (select: (s: { user: { id: string } }) => string) => select({ user: { id: "me" } }),
}));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/features/flair/useCardFrame", () => ({ useCardFrame: () => null }));
vi.mock("@/features/zone-match/api/zoneItems", () => ({ useOwnedBall: () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));

it.each(["mobile", "desktop"] as const)("keeps the %s chip on the active viewer’s Kick Off table", variant => {
  board.games = null;
  board.entry = null;
  const menu = () => <AppShellProfileMenu variant={variant} playerStats={{ username: "Player" } as PlayerStats} onRequestLogout={vi.fn()} />;
  const { container, rerender } = render(menu());
  const chip = () => container.querySelector("[data-qb-profile-trigger]")?.textContent;
  expect(chip()).toContain("–");
  board.games = ["zone_match"];
  rerender(menu());
  expect(chip()).toContain("–");
  board.entry = { id: "other", rankPoints: 9099, tier: "GOAT" };
  rerender(menu());
  expect(chip()).toContain("–");
  board.entry = { id: "me", rankPoints: 1011, tier: "Starting11" };
  rerender(menu());
  expect(chip()).toContain("1,011");
  board.games = [];
  board.failed = true;
  rerender(menu());
  expect(chip()).toContain("–");
  board.failed = false;
  rerender(menu());
  expect(chip()).toContain("1,014");
});
