import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RewardsState } from "@/features/rewards/rewards.api";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: string, values?: Record<string, string | number>) => (values ? `${key}:${Object.values(values).join("/")}` : key) }),
}));
vi.mock("motion/react", async (original) => ({ ...(await original<typeof import("motion/react")>()), useReducedMotion: () => true }));
vi.mock("@/features/store/components/CoinIcon", () => ({ CoinIcon: () => <i data-coin /> }));
vi.mock("@/features/flair/unlock/BadgeUnlockStrip", () => ({ BadgeUnlockStrip: () => null }));
vi.mock("@/features/unlock/useUnlockFeed", () => ({ useUnlockFeedEnabled: () => true }));

const { StreakMoment } = await import("../StreakMoment");
const { momentForFinish } = await import("../streakMoments");
const { sheetHasContent } = await import("@/features/rewards/RewardSheet");

afterEach(cleanup);

const tiers = [{ from: 1, coins: 300 }, { from: 3, coins: 400 }, { from: 7, coins: 500 }, { from: 14, coins: 650 }, { from: 30, coins: 800 }, { from: 60, coins: 1000 }];
const week = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"].map((day, i) => ({ day, state: i < 2 ? "win" as const : "future" as const }));
const state = (over: { days: number; coins?: number; milestone?: number | null; receipts?: unknown[]; pay?: boolean }): RewardsState => ({
  enabled: true,
  streak: {
    rule: "sky_shot", today: "2026-12-22", days: over.days, countedToday: true, best: over.days, freezes: 3, freezesMax: 3, freezeCoins: 500,
    todayEndsAt: "2026-12-23T03:00:00.000Z", week, saved: null, lost: null, nextCelebration: 3, milestones: [], every: { days: 30, coins: 0 },
    ...(over.pay === false ? {} : { pay: { today: over.coins ?? 300, todayDays: over.days, next: { days: 3, coins: 400, inDays: 3 - over.days }, tiers } }),
  },
  finish: {
    source: "sky_shot", ref: "run-1", game: "sky_shot", outcome: "counted", reason: null, coins: over.coins ?? 0, matchday: null,
    streak: { day: "2026-12-22", days: over.days, extended: true, milestone: over.milestone ?? null, freezeEarned: false, ...(over.coins === undefined ? {} : { coins: over.coins }) },
    receipts: over.receipts ?? [],
  },
} as unknown as RewardsState);

describe("the streak moment after Longshot", () => {
  it("carries the day's coins and the ladder when the backend sends them", () => {
    const moment = momentForFinish(state({ days: 2, coins: 300 }));
    expect(moment).toMatchObject({ kind: "extended", days: 2, pay: { coins: 300, todayDays: 2, next: { days: 3, coins: 400 } } });
    // The coins also come off the day's own receipt (a finish read back later).
    const fromReceipt = momentForFinish(state({ days: 2, receipts: [{ kind: "streak", coins: 300, game: null, detail: { days: 2, daily: true } }] }));
    expect(fromReceipt?.pay?.coins).toBe(300);
  });

  it("shows no coins for a backend from before the streak paid by the day", () => {
    expect(momentForFinish(state({ days: 2, pay: false }))).toMatchObject({ kind: "extended", pay: null });
  });

  it("a milestone's coins are the day's: the reward chips keep the freeze only", () => {
    const moment = momentForFinish(state({ days: 7, coins: 500, milestone: 7 }));
    expect(moment).toMatchObject({ kind: "milestone", pay: { coins: 500 }, reward: { freeze: false } });
  });

  it("shows what the day paid, every step of the ladder with the reached ones lit, and the next step", () => {
    const moment = momentForFinish(state({ days: 8, coins: 500 }))!;
    const view = render(<StreakMoment data={{ ...moment, pay: { ...moment.pay!, next: { days: 14, coins: 650, inDays: 6 } } }} onClose={() => undefined} />);
    const card = document.querySelector("[data-streak-pay-card]")!;
    expect(card.querySelector("[data-streak-pay-coins]")).toHaveAttribute("data-streak-pay-coins", "500");
    expect(card.querySelector("[data-count-up]")).toHaveTextContent("500");
    const steps = [...card.querySelectorAll("[data-tier]")];
    expect(steps.map((step) => step.getAttribute("data-tier"))).toEqual(["1", "3", "7", "14", "30", "60"]);
    expect(steps.filter((step) => step.hasAttribute("data-reached")).map((step) => step.getAttribute("data-tier"))).toEqual(["1", "3", "7"]);
    expect(card.querySelector('[aria-current="step"]')).toHaveAttribute("data-tier", "7");
    expect(card.querySelector("[data-streak-pay-next]")).toHaveTextContent("streak.payNext:14/650");
    expect(document.querySelector("#streak-moment-title")).toHaveTextContent("streak.extendedTitle");
    view.unmount();
  });

  it("day 1 says the streak started, and the top of the ladder says so instead of a next step", () => {
    const first = momentForFinish(state({ days: 1, coins: 300 }))!;
    const view = render(<StreakMoment data={first} onClose={() => undefined} />);
    expect(document.querySelector("#streak-moment-title")).toHaveTextContent("streak.startedTitle");
    view.unmount();
    const top = momentForFinish(state({ days: 61, coins: 1000 }))!;
    render(<StreakMoment data={{ ...top, pay: { ...top.pay!, next: null } }} onClose={() => undefined} />);
    expect(document.querySelector("[data-streak-pay-next]")).toHaveTextContent("streak.payTop:1,000");
    expect(document.querySelector('[aria-current="step"]')).toHaveAttribute("data-tier", "60");
  });
});

describe("what a reward sheet has to tell", () => {
  const tr = (key: string) => key;
  const withReceipts = (receipts: unknown[], finish: Record<string, unknown> = {}) => ({ ...state({ days: 2 }), finish: { ...state({ days: 2 }).finish!, receipts, ...finish } }) as unknown as RewardsState;

  it("the day's streak coins, a ranked game's pay and a token first finish are rows", () => {
    expect(sheetHasContent(withReceipts([{ kind: "streak", coins: 300, game: null, detail: { days: 2, daily: true } }]), tr)).toBe(true);
    expect(sheetHasContent(withReceipts([{ kind: "first_finish", coins: 100, game: "auction", detail: { base: 100, bonus: 0, kind: "ranked_game" } }]), tr)).toBe(true);
    expect(sheetHasContent(withReceipts([{ kind: "first_finish", coins: 25, game: "pistas", detail: { base: 25, bonus: 0, kind: "daily" } }]), tr)).toBe(true);
  });

  it("a rated result (no receipts) and a zero-coin streak mark have nothing to show; a capped ranked game explains itself", () => {
    expect(sheetHasContent(withReceipts([], { outcome: "replay" }), tr)).toBe(false);
    expect(sheetHasContent(withReceipts([{ kind: "streak", coins: 0, game: null, detail: { days: 3 } }], { outcome: "replay" }), tr)).toBe(false);
    expect(sheetHasContent(withReceipts([], { outcome: "capped", reason: "ranked_limit" }), tr)).toBe(true);
  });
});
