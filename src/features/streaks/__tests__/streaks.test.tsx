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

  it("notices: saved once per covered days; a lost streak has none (its repair is in the streak window)", () => {
    expect(noticeFor(base)).toBeNull();
    const saved = noticeFor({ ...base, saved: { days: ["2026-12-02"], freezesLeft: 2 } });
    expect(saved).toMatchObject({ key: "saved:2026-12-02", data: { kind: "saved", revealDay: "2026-12-02", savedCount: 1 } });
    const lost = noticeFor({ ...base, days: 0, lost: { days: 23, lostDay: "2026-12-01", canRepair: true, pending: false, repairCoins: 1000, repairUntil: "2026-12-04T20:00:00Z" } });
    expect(lost).toBeNull();
  });

  it("a finish that opened today's streak day is a moment; a milestone carries what it paid; other finishes are none", () => {
    const state = { streak: { ...base, countedToday: true, days: 7 }, finish: {
      source: "rank:room", ref: "r", game: "ranked:tenable", outcome: "counted", reason: null, coins: 400, matchday: null,
      streak: { day: "2026-12-03", days: 7, extended: true, milestone: 7, freezeEarned: true },
      receipts: [{ kind: "streak", coins: 300, game: null, detail: {} }, { kind: "first_finish", coins: 100, game: null, detail: {} }],
    } } as unknown as RewardsState;
    expect(momentForFinish(state)).toMatchObject({ kind: "milestone", days: 7, revealDay: "2026-12-03", reward: { coins: 300, freeze: true } });
    expect(momentForFinish({ ...state, finish: { ...state.finish!, streak: { ...state.finish!.streak!, extended: false } } })).toBeNull();
  });
});

describe("StreakMoment", () => {
  it("extended, milestone and saved are an animation only: no buttons or coins, the title for screen readers, closed by itself", () => {
    // Only the clock: motion keeps the real animation frames, which later tests in this file rely on.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      for (const data of [
        { kind: "extended" as const, days: 12, rule: "win" as const, week, revealDay: null, freezes: 2, freezesMax: 3 },
        { kind: "milestone" as const, days: 7, rule: "win" as const, week, freezes: 3, freezesMax: 3, reward: { coins: 300, freeze: true } },
        { kind: "saved" as const, days: 9, rule: "win" as const, week, revealDay: null, freezes: 0, freezesMax: 3, freezeCoins: 500, savedCount: 1 },
      ]) {
        const onClose = vi.fn();
        const { baseElement, unmount } = render(<StreakMoment data={data} onClose={onClose} onBuyFreeze={() => undefined} />);
        const root = baseElement.querySelector("[data-streak-animation]")!;
        expect(root.getAttribute("data-streak-moment")).toBe(data.kind);
        expect(root.querySelector("[data-scoreboard]")?.getAttribute("data-scoreboard")).toBe(String(data.days));
        expect(root.querySelectorAll("button")).toHaveLength(0);
        expect(root.querySelector("[data-streak-rewards]")).toBeNull();
        expect(root.querySelector("h2")).toBeNull();
        expect(root.getAttribute("aria-label")).toContain(String(data.days));
        act(() => { vi.advanceTimersByTime(1_500); });
        expect(onClose).not.toHaveBeenCalled();
        act(() => { vi.advanceTimersByTime(200); });
        expect(onClose).toHaveBeenCalledTimes(1);
        unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("holds focus while it covers the page; a dialog opened over it keeps its own Escape", () => {
    const onClose = vi.fn();
    const under = document.createElement("button");
    document.body.appendChild(under);
    under.focus();
    const { baseElement, unmount } = render(<StreakMoment data={{ kind: "saved", days: 5, rule: "win", week, revealDay: null, freezes: 1, freezesMax: 3, savedCount: 1 }} onClose={onClose} />);
    const root = baseElement.querySelector<HTMLElement>("[data-streak-animation]")!;
    expect(document.activeElement).toBe(root);
    const dialog = document.createElement("div");
    dialog.setAttribute("aria-modal", "true");
    document.body.appendChild(dialog);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    dialog.remove();
    fireEvent.keyDown(root, { key: "Enter" });
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();
    expect(document.activeElement).toBe(under);
    under.remove();
  });

  it("a Radix dialog (no aria-modal, its own focus trap) opened over it keeps focus; no tug of war", () => {
    const { unmount } = render(<StreakMoment data={{ kind: "extended", days: 3, rule: "win", week, revealDay: null, freezes: 0, freezesMax: 3 }} onClose={() => undefined} />);
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("data-state", "open");
    const inside = document.createElement("button");
    dialog.appendChild(inside);
    document.body.appendChild(dialog);
    let pulls = 0;
    const trap = (event: FocusEvent) => {
      if (dialog.contains(event.target as Node) || ++pulls > 50) return;
      inside.focus();
    };
    document.addEventListener("focusin", trap);
    inside.focus();
    expect(document.activeElement).toBe(inside);
    expect(pulls).toBe(0);
    document.removeEventListener("focusin", trap);
    dialog.remove();
    unmount();
  });

  it("a dialog that opens over it mid-way holds the end until it closes (nothing ends unseen)", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const onClose = vi.fn();
      const { unmount } = render(<StreakMoment data={{ kind: "extended", days: 4, rule: "win", week, revealDay: null, freezes: 0, freezesMax: 3 }} onClose={onClose} />);
      const letter = document.createElement("div");
      letter.setAttribute("role", "dialog");
      letter.setAttribute("data-state", "open");
      document.body.appendChild(letter);
      act(() => { vi.advanceTimersByTime(5_000); });
      expect(onClose).not.toHaveBeenCalled();
      letter.remove();
      act(() => { vi.advanceTimersByTime(600); });
      expect(onClose).toHaveBeenCalledTimes(1);
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("a dialog that opened under it (a trophy below its layer) does not hold it open", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const original = document.elementFromPoint;
    try {
      const onClose = vi.fn();
      const { baseElement, unmount } = render(<StreakMoment data={{ kind: "extended", days: 4, rule: "win", week, revealDay: null, freezes: 0, freezesMax: 3 }} onClose={onClose} />);
      const root = baseElement.querySelector<HTMLElement>("[data-streak-animation]")!;
      document.elementFromPoint = () => root;
      const trophy = document.createElement("div");
      trophy.setAttribute("aria-modal", "true");
      document.body.appendChild(trophy);
      act(() => { vi.advanceTimersByTime(2_300); });
      expect(onClose).toHaveBeenCalledTimes(1);
      trophy.remove();
      unmount();
    } finally {
      document.elementFromPoint = original;
      vi.useRealTimers();
    }
  });

  it("an open Radix menu (role=menu, no aria-modal) keeps focus too", () => {
    const { unmount } = render(<StreakMoment data={{ kind: "saved", days: 2, rule: "win", week, revealDay: null, freezes: 1, freezesMax: 3, savedCount: 1 }} onClose={() => undefined} />);
    const menu = document.createElement("div");
    menu.setAttribute("role", "menu");
    menu.setAttribute("data-state", "open");
    const item = document.createElement("button");
    menu.appendChild(item);
    document.body.appendChild(menu);
    item.focus();
    expect(document.activeElement).toBe(item);
    menu.remove();
    unmount();
  });

  it("a tap or Esc ends the animation sooner, once", () => {
    const onClose = vi.fn();
    const { baseElement, unmount } = render(<StreakMoment data={{ kind: "extended", days: 12, rule: "win", week, revealDay: null, freezes: 2, freezesMax: 3 }} onClose={onClose} />);
    fireEvent.click(baseElement.querySelector("[data-streak-animation]")!);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();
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
    const { baseElement: container, unmount } = render(<StreakMoment data={{ kind: "milestone", days: 7, rule: "win", week, freezes: 3, freezesMax: 3, reward: { coins: 300, freeze: true } }} onClose={() => undefined} />);
    expect(container.textContent).not.toMatch(/bot|opponent|computer/i);
    unmount();
  });
});

describe("buying a freeze where it matters", () => {
  const saved = { kind: "saved" as const, days: 9, rule: "win" as const, week, revealDay: null, freezes: 0, freezesMax: 3, freezeCoins: 500, savedCount: 1 };

  it("warning with no freeze: Play, Buy a freeze, Later", () => {
    const { baseElement } = render(<StreakMoment data={{ ...saved, kind: "warning", until: new Date(Date.now() + 3_600_000).toISOString() }} onClose={() => undefined} onPlay={() => undefined} onBuyFreeze={() => undefined} />);
    const labels = [...baseElement.querySelectorAll("[data-streak-moment] button")].map((b) => b.textContent);
    expect(labels.slice(1)).toEqual(["Play", "Buy a freeze500", "Later"]);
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
    expect(sheet.textContent).toContain("Longshot streak");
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
