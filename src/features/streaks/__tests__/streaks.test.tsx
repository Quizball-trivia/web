import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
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
