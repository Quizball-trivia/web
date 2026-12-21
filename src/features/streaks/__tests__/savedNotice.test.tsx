import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import type { StreakState } from "@/features/rewards/rewards.api";

vi.mock("next/navigation", () => ({ usePathname: () => "/play" }));
vi.mock("motion/react", async (orig) => ({ ...(await orig<typeof import("motion/react")>()), useReducedMotion: () => true }));

const { StreakNotices } = await import("../StreakNotices");

const week = Array.from({ length: 7 }, (_, i) => ({ day: `2026-12-0${i + 1}`, state: i === 3 ? "today" : i < 3 ? "win" : "future" })) as StreakState["week"];
const saved: StreakState = {
  rule: "win", days: 4, countedToday: false, best: 9, freezes: 1, freezesMax: 3, freezeCoins: 500,
  todayEndsAt: "2099-12-03T20:00:00Z", week, saved: { days: ["2026-12-02"], freezesLeft: 1 }, lost: null, nextCelebration: 7,
  milestones: [], every: { days: 30, coins: 1500 },
};
const moment = () => document.querySelector("[data-streak-moment='saved']");
const pass = async (ms: number) => {
  for (let at = 0; at < ms; at += 100) await act(async () => { await vi.advanceTimersByTimeAsync(100); });
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("the streak-saved animation on Play", () => {
  it("waits while a ceremony is up, then plays once and is not counted as seen before it was shown", async () => {
    const ceremony = document.createElement("div");
    ceremony.setAttribute("aria-modal", "true");
    document.body.appendChild(ceremony);
    const view = render(<StreakNotices streak={saved} />);
    await pass(5_000);
    expect(moment()).toBeNull();
    expect(window.localStorage.getItem("quizball:streak:seen")).toBeNull();

    ceremony.remove();
    await pass(1_200);
    expect(moment()).not.toBeNull();
    fireEvent.click(moment()!);
    await pass(500);
    expect(moment()).toBeNull();
    view.unmount();

    render(<StreakNotices streak={saved} />);
    await pass(2_000);
    expect(moment()).toBeNull();
  });
});
