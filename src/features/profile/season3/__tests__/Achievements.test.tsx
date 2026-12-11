import { describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Achievement } from "@/types/game";
import { AchievementsBlock, AchievementsScreen, AchievementsSection } from "../Achievements";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn(), t: (key: string, p?: Record<string, unknown>) => (p ? `${key}:${JSON.stringify(p)}` : key) }),
}));
vi.mock("@/features/play-redesign/v2/ArtPanel", () => ({ ArtPanel: () => null }));
vi.mock("@/features/leaderboard/components/GameSelector", () => ({ useGameName: () => (slug: string) => slug, playHref: () => null }));
vi.mock("@/lib/auth/useIsGuest", () => ({ useIsGuest: () => false }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const a = (id: string, unlocked: boolean, progress: number, target: number, unlockedAt: string | null = null): Achievement => ({
  id, title: { en: `T ${id}` }, description: { en: `How ${id}` }, icon: "Trophy", unlocked, progress, target, unlockedAt,
});
const list = [
  a("debut_match", true, 1, 1, "2026-11-08T10:00:00Z"),
  a("hat_trick_hero", true, 1, 1, null),
  a("lightning_counter", false, 0, 1),
  a("winning_streak", false, 3, 5),
  a("multiplayer_master", false, 8, 10),
];

function Harness({ isSelf }: { isSelf: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <AchievementsSection achievements={list} isSelf={isSelf} onOpen={() => setOpen(true)} />
      <AchievementsScreen open={open} onOpenChange={setOpen} achievements={list} isSelf={isSelf} playerName="Rival" />
    </>
  );
}

describe("Achievements", () => {
  it("own block: earned medals plus the closest three; tapping it opens the whole collection", () => {
    render(<Harness isSelf />);
    const block = document.querySelector("[data-profile-achievements]") as HTMLElement;
    expect(within(block).getByText("2/5")).toBeTruthy();
    expect([...block.querySelectorAll("[data-achievement-icon]")].map((el) => [el.getAttribute("data-achievement-icon"), el.hasAttribute("data-locked")])).toEqual([
      ["debut_match", false], ["hat_trick_hero", false], ["multiplayer_master", true], ["winning_streak", true], ["lightning_counter", true],
    ]);

    fireEvent.click(block.querySelector("[data-profile-achievements-open]")!);
    const screenEl = document.querySelector("[data-achievements-screen]") as HTMLElement;
    expect(screenEl.getAttribute("data-achievements-screen")).toBe("self");
    expect(within(screenEl).getByText('profileS3.earnedCount:{"earned":2,"total":5}')).toBeTruthy();
    expect(screenEl.querySelectorAll("[data-achievement-tile]")).toHaveLength(5);
    expect(within(screenEl).getByText("8/10")).toBeTruthy();
    // Earned with a date, and earned before the unlock row existed: no invented date.
    expect(within(screenEl).getByText(/profileS3.earnedOn:.*Nov 8, 2026/)).toBeTruthy();
    expect(within(screenEl).getByText("profileS3.earned", { selector: "[data-achievement-tile] span" })).toBeTruthy();
  });

  it("a tile opens its detail with how to earn it and the progress", () => {
    render(<Harness isSelf />);
    fireEvent.click(screen.getByRole("button", { name: /profileS3.seeAll/ }));
    fireEvent.click(document.querySelector('[data-achievement-tile="winning_streak"]')!);
    const detail = screen.getByRole("dialog", { name: "T winning_streak" });
    expect(within(detail).getByText("How winning_streak")).toBeTruthy();
    expect(within(detail).getByText("3/5")).toBeTruthy();
    expect(within(detail).getByText("achievements.locked")).toBeTruthy();
  });

  it("another player's: earned only, with the count; their locked progress stays private", () => {
    render(<Harness isSelf={false} />);
    const block = document.querySelector("[data-profile-achievements]") as HTMLElement;
    expect(block.querySelectorAll("[data-locked]")).toHaveLength(0);
    expect(within(block).queryByText("profileS3.almostThere")).toBeNull();
    fireEvent.click(block.querySelector("[data-profile-achievements-open]")!);
    const screenEl = document.querySelector("[data-achievements-screen]") as HTMLElement;
    expect(screenEl.getAttribute("data-achievements-screen")).toBe("other");
    expect([...screenEl.querySelectorAll("[data-achievement-tile]")].map((el) => el.getAttribute("data-achievement-tile"))).toEqual(["debut_match", "hat_trick_hero"]);
    expect(screenEl.querySelector("[data-achievements-locked]")).toBeNull();
    expect(within(screenEl).getByText('profileS3.earnedCount:{"earned":2,"total":5}')).toBeTruthy();
    expect(within(screenEl).getByText("Rival")).toBeTruthy();
  });

  it("closing returns focus to what opened it: the tile, then the profile button", async () => {
    render(<AchievementsBlock achievements={list} isSelf playerName="Rival" />);
    const seeAll = screen.getByRole("button", { name: /profileS3.seeAll/ });
    seeAll.focus();
    fireEvent.click(seeAll);
    const tile = document.querySelector('[data-achievement-tile="debut_match"]') as HTMLElement;
    tile.focus();
    fireEvent.click(tile);
    fireEvent.click(within(screen.getByRole("dialog", { name: "T debut_match" })).getByRole("button", { name: "common.close" }));
    await waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-achievement-tile="debut_match"]')));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(document.querySelector("[data-achievements-screen]")).toBeNull());
    expect(document.activeElement).toBe(seeAll);
  });

  it("every catalogue achievement has its own art", async () => {
    const { hasAchievementArt } = await import("../achievementIcons");
    for (const id of ["debut_match", "hat_trick_hero", "lightning_counter", "clean_sheet", "winning_streak", "multiplayer_master", "trophy_collector"]) {
      expect(hasAchievementArt(id)).toBe(true);
    }
    expect(hasAchievementArt("future_badge")).toBe(false);
  });
});
