import { act, cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/** Longshot: an answer looked up in the background while the player plays on. The run is the daily hook's (mocked). */
const daily = vi.hoisted(() => ({ current: null as unknown as Record<string, unknown> }));

const scene = vi.hoisted(() => ({ kick: null as { key: string; points: number } | null }));
vi.mock("next/dynamic", () => ({ default: () => (props: { kick?: typeof scene.kick }) => { if ("kick" in props) scene.kick = props.kick ?? null; return null; } }));
// The game preloads its 3D scene; that import could outlive the test and fail the run.
vi.mock("./SkyShotScene", () => ({ SkyShotScene: () => null }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/features/wordgames/daily/useWordDaily", () => ({ useWordDaily: () => daily.current, useServerNow: () => Date.parse("2026-12-22T12:00:00Z") }));
vi.mock("@/features/rewards/rewards.api", async (original) => ({ ...(await original<typeof import("@/features/rewards/rewards.api")>()), fetchRewards: async () => null }));
vi.mock("@/features/streaks/usePlayerStreak", () => ({ usePlayerStreak: () => ({ member: null }) }));
vi.mock("@/hooks/usePlayerAvatar", () => ({ usePlayerAvatar: () => ({ avatarCustomization: null }) }));
vi.mock("@/features/store/components/CoinIcon", () => ({ CoinIcon: () => null }));
vi.mock("@/features/marketing/public/PublicLinks", () => ({ SignInLink: () => null }));
vi.mock("./skyShot.game", async (original) => ({ ...(await original<typeof import("./skyShot.game")>()), loadSkyShotStreak: async () => ({ current: 3, best: 3, playedToday: true }) }));

vi.mock("./SkyShotRanking", () => ({ SkyShotRanking: () => null }));
window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as never;

const { SkyShotGame } = await import("./SkyShotGame");

const lost = { tier: null, points: 0, found: null, prompt: null, obvious: null, rarest: null, total: null };
type Check = { kick: number; text: string; status: "waiting" | "yes" | "no" | "unsure"; points: number };
const waiting = (over: Partial<Check> = {}): Check => ({ kick: 1, text: "Brenmoor", status: "waiting", points: 0, ...over });
const refresh = vi.fn(async () => undefined);
const hook = (checks: Check[], over: object = {}, view = "play") => ({
  today: "2026-12-22", day: "2026-12-22", days: ["2026-12-22"], versions: {}, authReady: true, autoStart: { due: false, ready: true, chosen: false, listDay: null, spend: () => {} }, owner: "guest", guestLockedOut: false, guestOnPastBoard: false, todayMissing: false,
  run: { run: { id: "run-1", version: 3 } }, view, setView: vi.fn(), pending: null, notice: null, clock: { serverMs: 0, perfMs: 0 }, boardRefresh: 0,
  state: {
    done: false, open: true, kick: 1, totalKicks: 7, kickMs: 25_000, tierPoints: [10, 30, 60, 85, 100], maxScore: 700, score: 0, prompt: null, lockedUntil: null, attempt: 1,
    last: { n: 0, kind: "unsure", text: "Brenmoor" }, deadline: "2026-12-22T12:00:20Z", checkingUntil: null, serverNow: "2026-12-22T12:00:00Z", settled: null, results: [lost], ranked: false, checks, ...over,
  },
  play: vi.fn(), openDay: vi.fn(), next: vi.fn(), answer: vi.fn(), reload: vi.fn(), refresh,
});
const flush = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
const note = () => document.querySelector<HTMLElement>("[data-sky-shot-note]");
let view: ReturnType<typeof render>;
const show = async (state: ReturnType<typeof hook>) => {
  daily.current = state;
  const screen = <SkyShotGame locale="en" onExit={() => undefined} />;
  if (view) view.rerender(screen); else view = render(screen);
  await flush(500);
};

// One fake clock for the whole file: the animation loop does not survive a change of clocks between two tests.
beforeAll(() => { vi.useFakeTimers(); });
afterAll(() => { vi.useRealTimers(); });
beforeEach(() => { vi.clearAllMocks(); });
afterEach(() => { cleanup(); view = undefined as never; });

describe("Longshot: an answer looked up while the player plays on", () => {
  it("says so, leaves the box open, and reads the run until the verdict is in", async () => {
    await show(hook([waiting()]));
    expect(note()).toHaveAttribute("data-sky-shot-note", "checking");
    expect(note()).toHaveTextContent("still being checked. Try another answer");
    expect(document.querySelector("input")).not.toBeDisabled();
    await flush(5_000);
    expect(refresh.mock.calls.length).toBeGreaterThanOrEqual(2);
    await show(hook([waiting({ status: "no" })]));
    expect(note()).toHaveTextContent("“Brenmoor” doesn’t fit");
    const reads = refresh.mock.calls.length;
    await flush(10_000);
    expect(refresh).toHaveBeenCalledTimes(reads);
    await show(hook([waiting({ status: "unsure" })]));
    expect(note()).toHaveAttribute("data-sky-shot-note", "open");
  });

  it("keeps showing it beside the next answer, and reads an older server's run as before", async () => {
    await show(hook([waiting()], { last: { n: 1, kind: "wrong", text: "Tarnwick" } }));
    expect(note()).toHaveTextContent("Tarnwick");
    expect(document.querySelector("[data-sky-shot-waiting]")).toHaveTextContent("Brenmoor");
    await show(hook(undefined as never));
    await flush(1_000);
    expect(note()).toHaveAttribute("data-sky-shot-note", "open");
  });

  it("on a kick lost to the clock says the points may yet come, and flies it when they do", async () => {
    const over = { open: false, deadline: null, results: [lost, lost], settled: { ...lost, reason: "time" } };
    await show(hook([waiting()], over));
    await flush(7_000);
    expect(document.querySelector("[data-sky-shot-later]")).toHaveTextContent("If it’s right, you get the points");
    const found = { ...lost, tier: 3, points: 85, found: "Brenmoor" };
    await show(hook([waiting({ status: "yes", points: 85 })], { ...over, score: 85, results: [lost, found], settled: { ...found, reason: "found" } }));
    // A new flight: the result waits for the ball again.
    expect(document.querySelector("[data-sky-shot-climb]")).toBeNull();
    await flush(7_000);
    expect(document.querySelector("[data-sky-shot-climb]")).toHaveTextContent("+85");
    expect(document.querySelector("[data-sky-shot-late]")).toBeNull();
  });

  it("says that an earlier answer may count instead of an easier one, and flies the kick again when it does", async () => {
    const easy = { ...lost, tier: 0, points: 10, found: "Tarnwick" };
    const over = (kick: typeof easy) => ({ open: false, deadline: null, score: kick.points, results: [lost, kick], settled: { ...kick, reason: "found" } });
    await show(hook([waiting()], over(easy)));
    await flush(7_000);
    expect(document.querySelector("[data-sky-shot-later]")).toHaveTextContent("If it’s worth more, it counts instead");
    const first = scene.kick?.key;
    await show(hook([waiting({ status: "yes", points: 75 })], over({ ...lost, tier: 3, points: 85, found: "Brenmoor" })));
    expect(scene.kick).toMatchObject({ points: 85 });
    expect(scene.kick?.key).not.toBe(first);
    await flush(7_000);
    expect(document.querySelector("[data-sky-shot-climb]")).toHaveTextContent("+85");
    expect(document.querySelector("[data-sky-shot-later]")).toBeNull();
    // Nothing is worth more than the rarest tier.
    await show(hook([waiting()], over({ ...lost, tier: 4, points: 100, found: "Sollen" })));
    await flush(7_000);
    expect(document.querySelector("[data-sky-shot-later]")).toBeNull();
  });

  it("announces points of an earlier kick, once", async () => {
    await show(hook([waiting({ kick: 0 })]));
    await show(hook([waiting({ kick: 0, status: "yes", points: 85 })], { score: 85 }));
    expect(document.querySelector("[data-sky-shot-late]")).toHaveTextContent("“Brenmoor” was right!+85");
    await flush(5_000);
    await show(hook([waiting({ kick: 0, status: "yes", points: 85 })], { score: 85 }));
    await flush(1_000);
    expect(document.querySelector("[data-sky-shot-late]")).toBeNull();
  });

  it("announces two of them one after the other", async () => {
    const both = (status: "waiting" | "yes", points: number) => [waiting({ kick: 0, status, points }), waiting({ kick: 1, text: "Tarnwick", status, points: points && 60 })];
    await show(hook(both("waiting", 0), { kick: 2 }));
    await show(hook(both("yes", 85), { kick: 2, score: 145 }));
    expect(document.querySelector("[data-sky-shot-late]")).toHaveTextContent("Brenmoor");
    await flush(4_500);
    await flush(1_000);
    expect(document.querySelector("[data-sky-shot-late]")).toHaveTextContent("“Tarnwick” was right!+60");
    await flush(4_500);
    await flush(1_000);
    expect(document.querySelector("[data-sky-shot-late]")).toBeNull();
  });

  it("leaves them with the board they belong to", async () => {
    await show(hook([waiting({ kick: 0 })]));
    await show(hook([waiting({ kick: 0, status: "yes", points: 85 })], { score: 85 }));
    expect(document.querySelector("[data-sky-shot-late]")).not.toBeNull();
    await show({ ...hook([]), run: { run: { id: "run-2", version: 1 } } });
    await flush(1_000);
    expect(document.querySelector("[data-sky-shot-late]")).toBeNull();
  });

  it("flies the whole climb again when points come on the result screen", async () => {
    const over = { done: true, open: false, deadline: null, kick: 6, results: Array.from({ length: 7 }, () => lost), settled: { ...lost, reason: "time" } };
    await show(hook([waiting({ kick: 6 })], over, "end"));
    const first = scene.kick?.key;
    expect(first).toBeTruthy();
    await show(hook([waiting({ kick: 6, status: "yes", points: 85 })], { ...over, score: 85 }, "end"));
    expect(scene.kick).toMatchObject({ points: 85 });
    expect(scene.kick?.key).not.toBe(first);
  });

  it("the result shows which kick may still get its points", async () => {
    const results = Array.from({ length: 7 }, () => lost);
    await show(hook([waiting({ kick: 6 })], { done: true, open: false, deadline: null, kick: 6, results, settled: { ...lost, reason: "time" } }, "end"));
    expect(document.querySelector("[data-sky-shot-later]")).toHaveTextContent("Brenmoor");
  });
});
