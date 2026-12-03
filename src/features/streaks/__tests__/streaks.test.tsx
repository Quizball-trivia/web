import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import type { RewardsState, StreakState } from "@/features/rewards/rewards.api";
import { momentForFinish, noticeFor } from "../streakMoments";
import { atRisk, timeLeft } from "../streakTime";
import { StreakMoment } from "../StreakMoment";

vi.mock("motion/react", async (orig) => ({ ...(await orig<typeof import("motion/react")>()), useReducedMotion: () => true }));

const week = ["win", "win", "freeze", "today", "future", "future", "future"].map((state, i) => ({ day: `2026-11-${30 + i > 30 ? "30" : "30"}`.replace("11-30", i === 0 ? "11-30" : `12-0${i}`), state })) as StreakState["week"];
const base: StreakState = {
  rule: "win", days: 4, countedToday: false, best: 9, freezes: 2, freezesMax: 3, freezeCoins: 500,
  todayEndsAt: "2026-12-03T20:00:00Z", week, saved: null, lost: null, nextCelebration: 7,
  milestones: [], every: { days: 30, coins: 1500 },
};

describe("streak helpers", () => {
  it("time left and the evening warning (last 6 hours, today not won, a streak to lose)", () => {
    const now = Date.parse("2026-12-03T16:48:00Z");
    expect(timeLeft("2026-12-03T20:00:00Z", now)).toBe("3h 12m");
    expect(timeLeft("2026-12-03T16:00:00Z", now)).toBeNull();
    expect(atRisk(base, now)).toBe(true);
    expect(atRisk({ ...base, countedToday: true }, now)).toBe(false);
    expect(atRisk({ ...base, days: 0 }, now)).toBe(false);
    expect(atRisk(base, Date.parse("2026-12-03T10:00:00Z"))).toBe(false);
  });

  it("notices: lost first (once per lost day), else saved (once per covered days)", () => {
    expect(noticeFor(base)).toBeNull();
    const saved = noticeFor({ ...base, saved: { days: ["2026-12-02"], freezesLeft: 2 } });
    expect(saved).toMatchObject({ key: "saved:2026-12-02", data: { kind: "saved", revealDay: "2026-12-02", savedCount: 1 } });
    const lost = noticeFor({ ...base, days: 0, lost: { days: 23, lostDay: "2026-12-01", canRepair: true, pending: false, repairCoins: 1000, repairUntil: "2026-12-04T20:00:00Z" } });
    expect(lost).toMatchObject({ key: "lost:2026-12-01", data: { kind: "lost", days: 23, lost: { canRepair: true } } });
  });

  it("a finish that opened today's streak day is a moment; a milestone carries what it paid; other finishes are none", () => {
    const state = { streak: { ...base, countedToday: true, days: 7 }, finish: {
      source: "rank:room", ref: "r", game: "ranked:tenable", outcome: "counted", reason: null, coins: 400, matchday: null,
      streak: { day: "2026-12-03", days: 7, extended: true, milestone: 7, freezeEarned: true },
      receipts: [{ kind: "streak", coins: 300, helplines: 1, game: null, detail: {} }, { kind: "first_finish", coins: 100, helplines: 0, game: null, detail: {} }],
    } } as unknown as RewardsState;
    expect(momentForFinish(state)).toMatchObject({ kind: "milestone", days: 7, revealDay: "2026-12-03", reward: { coins: 300, helplines: 1, freeze: true } });
    expect(momentForFinish({ ...state, finish: { ...state.finish!, streak: { ...state.finish!.streak!, extended: false } } })).toBeNull();
  });
});

describe("StreakMoment", () => {
  it("reduced motion shows the final frame at once; Skip and Esc close", () => {
    const onClose = vi.fn();
    const { baseElement: container, getByText } = render(<StreakMoment data={{ kind: "extended", days: 12, rule: "win", week, revealDay: null, freezes: 2, freezesMax: 3 }} onClose={onClose} />);
    expect(container.querySelector("[data-scoreboard]")?.getAttribute("data-scoreboard")).toBe("12");
    expect(getByText("Streak extended")).toBeTruthy();
    fireEvent.click(container.querySelector("[data-streak-skip]")!);
    fireEvent.keyDown(container.querySelector("[data-streak-moment]")!, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("lost: the ended streak, restore with its price, and maybe later", () => {
    const onRepair = vi.fn();
    const { baseElement: container } = render(<StreakMoment data={{ kind: "lost", days: 23, rule: "win", week, freezes: 3, freezesMax: 3, until: new Date(Date.now() + 3_600_000).toISOString(), lost: { canRepair: true, pending: false, repairCoins: 1000 } }} onClose={() => undefined} onRepair={onRepair} />);
    expect(container.querySelector("[data-scoreboard]")?.getAttribute("data-scoreboard")).toBe("23");
    fireEvent.click(container.querySelector("[data-streak-repair-buy]")!);
    expect(onRepair).toHaveBeenCalled();
    expect(container.querySelector("[data-streak-later]")).toBeTruthy();
  });

  it("nothing on screen says bot or opponent", () => {
    const { baseElement: container } = render(<StreakMoment data={{ kind: "milestone", days: 7, rule: "win", week, freezes: 3, freezesMax: 3, reward: { coins: 300, helplines: 1, freeze: true } }} onClose={() => undefined} />);
    expect(container.textContent).not.toMatch(/bot|opponent|computer/i);
  });
});

describe("buying a freeze where it matters", () => {
  const saved = { kind: "saved" as const, days: 9, rule: "win" as const, week, revealDay: null, freezes: 0, freezesMax: 3, freezeCoins: 500, savedCount: 1 };

  it("saved with no freeze left offers another under Continue; with one left it does not", () => {
    const onBuyFreeze = vi.fn();
    const { baseElement, unmount } = render(<StreakMoment data={saved} onClose={() => undefined} onBuyFreeze={onBuyFreeze} />);
    const buy = baseElement.querySelector("[data-streak-moment-buy-freeze]")!;
    expect(buy.textContent).toMatch(/Get another freeze.*500/);
    expect(baseElement.querySelector("[data-streak-continue]")!.compareDocumentPosition(buy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(buy);
    expect(onBuyFreeze).toHaveBeenCalled();
    unmount();
    const { baseElement: one } = render(<StreakMoment data={{ ...saved, freezes: 1 }} onClose={() => undefined} onBuyFreeze={onBuyFreeze} />);
    expect(one.querySelector("[data-streak-moment-buy-freeze]")).toBeNull();
  });

  it("warning with no freeze: Play online, Buy a freeze, Later", () => {
    const { baseElement } = render(<StreakMoment data={{ ...saved, kind: "warning", until: new Date(Date.now() + 3_600_000).toISOString() }} onClose={() => undefined} onPlay={() => undefined} onBuyFreeze={() => undefined} />);
    const labels = [...baseElement.querySelectorAll("[data-streak-moment] button")].map((b) => b.textContent);
    expect(labels.slice(1)).toEqual(["Play online", "Buy a freeze500", "Later"]);
  });

  it("the evening card: Play is a link, the freeze is a sibling button that opens the purchase", async () => {
    const { StreakRiskCard } = await import("../StreakNotices");
    const store = await import("../streakSheetStore");
    const now = Date.parse("2026-12-03T17:00:00Z");
    const { container } = render(<StreakRiskCard streak={{ ...base, freezes: 0 }} now={now} />);
    const link = container.querySelector("a[data-streak-risk-play]")!;
    expect(link.querySelector("button")).toBeNull();
    const buy = container.querySelector<HTMLButtonElement>("[data-streak-risk-freeze]")!;
    expect(link.contains(buy)).toBe(false);
    const seen: Array<string | undefined> = [];
    const spy = vi.spyOn(store, "openStreakSheet").mockImplementation((mode) => { seen.push(mode); });
    fireEvent.click(buy);
    expect(seen).toEqual(["freeze"]);
    spy.mockRestore();
    const { container: covered } = render(<StreakRiskCard streak={base} now={now} />);
    expect(covered.querySelector("[data-streak-risk-freeze]")).toBeNull();
  });
});

describe("Your streak sheet", () => {
  const host = async (streak: StreakState) => {
    const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
    const { StreakSheetHost } = await import("../StreakSheet");
    return render(<QueryClientProvider client={new QueryClient()}><StreakSheetHost streak={streak} coins={1200} /></QueryClientProvider>);
  };

  it("opens from anywhere, shows the streak, the week and the freezes with Buy, and Esc closes it", async () => {
    const { openStreakSheet, closeStreakSheet } = await import("../streakSheetStore");
    const { baseElement } = await host(base);
    expect(baseElement.querySelector("[data-streak-sheet]")).toBeNull();
    act(() => openStreakSheet());
    const sheet = baseElement.querySelector("[data-streak-sheet]")!;
    expect(sheet.getAttribute("data-streak-sheet")).toBe("view");
    expect(sheet.textContent).toContain("Your streak");
    expect(sheet.querySelector("[data-streak-panel-days]")?.getAttribute("data-streak-panel-days")).toBe("4");
    expect(sheet.querySelector("[data-streak-buy-freeze]")?.textContent).toMatch(/Buy.*500/);
    expect(sheet.querySelector("[data-streak-panel-repair]")).toBeNull();
    fireEvent.keyDown(sheet.querySelector("[role=dialog]")!, { key: "Escape" });
    expect(baseElement.querySelector("[data-streak-sheet]")).toBeNull();
    act(() => closeStreakSheet());
  });

  it("no Buy at the max; a repairable streak puts the repair first", async () => {
    const { openStreakSheet, closeStreakSheet } = await import("../streakSheetStore");
    const lost = { days: 23, lostDay: "2026-12-01", canRepair: true, pending: false, repairCoins: 1000, repairUntil: new Date(Date.now() + 3_600_000).toISOString() };
    const { baseElement } = await host({ ...base, days: 0, freezes: 3, lost });
    act(() => openStreakSheet());
    const panel = baseElement.querySelector("[data-streak-panel]")!;
    expect(panel.querySelector("[data-streak-buy-freeze]")).toBeNull();
    expect(panel.firstElementChild?.hasAttribute("data-streak-panel-repair")).toBe(true);
    act(() => closeStreakSheet());
  });

  it("freeze mode opens with the freeze purchase up", async () => {
    const { openStreakSheet, closeStreakSheet } = await import("../streakSheetStore");
    const { baseElement } = await host({ ...base, freezes: 0 });
    act(() => openStreakSheet("freeze"));
    await waitFor(() => expect(baseElement.querySelector('[data-streak-confirm="freeze"]')).not.toBeNull());
    act(() => closeStreakSheet());
  });
});
