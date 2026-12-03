import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, renderHook } from "@testing-library/react";
import { translate } from "@/lib/i18n/messages";
import type { RewardsState } from "@/features/rewards/rewards.api";
import { buildTodayModel, parseTodayVariant, type TodayVariant } from "../today/todayModel";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: never, params?: Record<string, string | number>) => translate("en", key, params) }),
}));
vi.mock("@/features/marketing/public/PublicLinks", () => ({
  SignInLink: ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={className}>{children}</span>,
}));

const COINS = [100, 100, 100, 100, 125, 150, 300];
/** A rewards state like the backend's: `matchdays` so far, today counted or not. */
function rewards({ matchdays, counted, streak = 0, freezes = 0, games = 0, goal }: {
  matchdays: number; counted: boolean; streak?: number; freezes?: number; games?: number; goal?: RewardsState["nextGoal"];
}): RewardsState {
  const lastStep = matchdays > 0 ? ((matchdays - 1) % 7) + 1 : 0;
  const cycleDone = counted ? lastStep : lastStep === 7 ? 0 : lastStep;
  const nextStep = (matchdays % 7) + 1;
  return {
    enabled: true, timeZone: "UTC", zoneSource: "browser", zoneChangeFrom: null,
    today: { day: "2026-11-30", counted, utcDay: "2026-11-30", gamesCounted: games, gamesCap: 6, dailiesCounted: 0, dailiesCap: 3, coins: 0 },
    calendar: { matchdays, steps: COINS.map((coins, i) => ({ step: i + 1, coins, helplines: i === 6 ? 1 : 0, done: i + 1 <= cycleDone, today: counted && i + 1 === lastStep })) },
    streak: {
      rule: "win", days: streak, countedToday: counted, best: streak, freezes, freezesMax: 3, freezeCoins: 500, todayEndsAt: "2026-12-01T00:00:00Z",
      week: [], saved: null, lost: null, nextCelebration: 3, milestones: [{ days: 3, coins: 100, helplines: 0, paid: false }], every: { days: 30, coins: 1500 },
    },
    debut: { unlocked: true, at: null }, finish: null,
    nextGoal: goal ?? (counted
      ? { kind: "calendar", number: matchdays + 1, step: nextStep, coins: COINS[nextStep - 1], helplines: nextStep === 7 ? 1 : 0 }
      : { kind: "matchday_today", number: matchdays + 1, coins: COINS[nextStep - 1] }),
  };
}
const member = (state: RewardsState | null, dailyDone = 0) => buildTodayModel({ isGuest: false, rewards: state, fallbackStreak: 5, dailyDone, dailyTotal: 8 });

describe("Today model", () => {
  it("not started today: the next step and what it pays", () => {
    const m = member(rewards({ matchdays: 2, counted: false, streak: 2, freezes: 1 }));
    expect(m).toMatchObject({ phase: "open", step: 3, ticked: 2, reward: { coins: 100, helplines: 0 }, streak: 2, freezes: { count: 1, max: 3 }, streakToday: "open", tomorrow: null });
  });

  it("today done: the step ticked today, and tomorrow's reward", () => {
    const m = member(rewards({ matchdays: 3, counted: true, streak: 3, games: 2 }));
    expect(m).toMatchObject({ phase: "done", step: 3, ticked: 3, reward: { coins: 100 }, tomorrow: { kind: "step", step: 4 }, games: { paid: 2, cap: 6, allPaid: false } });
  });

  it("Matchday 7 is up: 300 coins and a helpline", () => {
    const m = member(rewards({ matchdays: 6, counted: false, streak: 6 }));
    expect(m).toMatchObject({ phase: "open", step: 7, reward: { coins: 300, helplines: 1 } });
  });

  it("after Matchday 7 the next cycle starts at 1", () => {
    expect(member(rewards({ matchdays: 7, counted: true }))).toMatchObject({ step: 7, ticked: 7, tomorrow: { kind: "step", step: 1 }, reward: { coins: 100 } });
    expect(member(rewards({ matchdays: 7, counted: false }))).toMatchObject({ phase: "open", step: 1, ticked: 0 });
  });

  it("a streak bonus tomorrow wins over the calendar step", () => {
    const m = member(rewards({ matchdays: 6, counted: true, streak: 6, goal: { kind: "streak", days: 7, coins: 300, helplines: 1, inDays: 1 } }));
    expect(m).toMatchObject({ phase: "done", tomorrow: { kind: "streak", days: 7 }, reward: { coins: 300, helplines: 1 } });
  });

  it("streak 0; freezes are shown again now they are sold (owner 12-03)", () => {
    expect(member(rewards({ matchdays: 4, counted: false, freezes: 2 }))).toMatchObject({ streak: 0, freezes: { count: 2, max: 3 } });
  });

  it("all dailies and new games done", () => {
    const m = member(rewards({ matchdays: 10, counted: true, games: 6 }), 8);
    expect(m.dailies).toEqual({ done: 8, total: 8, allDone: true });
    expect(m.games).toEqual({ paid: 6, cap: 6, allPaid: true });
  });

  it("guest: a fresh calendar at Matchday 1, no streak, nothing done", () => {
    const m = buildTodayModel({ isGuest: true, rewards: null, fallbackStreak: 4, dailyDone: 3, dailyTotal: 8 });
    expect(m).toMatchObject({ phase: "guest", step: 1, ticked: 0, reward: { coins: 100 }, streak: null, games: null, dailies: { done: 0, allDone: false } });
    expect(m.steps).toHaveLength(7);
  });

  it("the next streak bonus: the first unpaid milestone ahead, then the next 'every 30 days'", () => {
    expect(member(rewards({ matchdays: 2, counted: false, streak: 2 })).nextBonus).toEqual({ days: 3, coins: 100, helplines: 0 });
    const past = rewards({ matchdays: 40, counted: true, streak: 31 });
    past.streak.milestones = [{ days: 3, coins: 100, helplines: 0, paid: true }];
    expect(member(past).nextBonus).toEqual({ days: 60, coins: 1500, helplines: 0 });
  });

  it("a member without the rewards state keeps the daily streak and dailies only", () => {
    expect(member(null, 2)).toMatchObject({ phase: "basic", steps: [], streak: 5, dailies: { done: 2, total: 8 } });
  });
});

describe("Today variant choice", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
    window.localStorage.clear();
  });
  const fresh = async () => {
    vi.resetModules();
    return import("../today/useTodayVariant");
  };

  it("parses only a, b, c and off", () => {
    expect(["a", "b", "c", "off", "x", null].map((v) => parseTodayVariant(v))).toEqual(["a", "b", "c", "off", null, null]);
  });

  it("defaults to option A, ?today=b is remembered, ?today=off shows the old bar", async () => {
    const first = await fresh();
    expect(renderHook(() => first.useTodayVariant()).result.current).toBe("a");
    window.history.replaceState(null, "", "/play?today=b");
    const second = await fresh();
    expect(renderHook(() => second.useTodayVariant()).result.current).toBe("b");
    window.history.replaceState(null, "", "/play");
    const third = await fresh();
    expect(renderHook(() => third.useTodayVariant()).result.current).toBe("b");
    window.history.replaceState(null, "", "/play?today=off");
    const fourth = await fresh();
    expect(renderHook(() => fourth.useTodayVariant()).result.current).toBeNull();
  });
});

describe("Today strip", () => {
  const strip = async (variant: TodayVariant, model: ReturnType<typeof member>) => {
    const { TodayStrip } = await import("../today/TodayStrip");
    return render(<TodayStrip variant={variant} model={model} />);
  };

  it.each(["a", "b", "c"] as const)("%s: not started shows the step, its reward and the facts", async (variant) => {
    const { container } = await strip(variant, member(rewards({ matchdays: 2, counted: false, streak: 2, freezes: 1 })));
    const button = container.querySelector("[data-today-open]")!;
    expect(button.getAttribute("data-today-phase")).toBe("open");
    expect(button.getAttribute("data-today-step")).toBe("3");
    expect(container.querySelector("[data-today-reward]")?.getAttribute("data-today-reward")).toBe("100");
    expect(container.querySelector("[data-today-dailies]")?.textContent).toBe("Dailies 0/8");
    expect(container.querySelector("[data-today-games]")?.textContent).toBe("First-play bonus 0/6");
    // "Matchday\u00A03": the number never wraps away from its word.
    expect(container.textContent).toMatch(variant === "b" ? /Play any game/ : /Play any game to tick Matchday\u00A03/);
  });

  it.each(["a", "b", "c"] as const)("%s: day 7 shows the helpline", async (variant) => {
    const { container } = await strip(variant, member(rewards({ matchdays: 6, counted: false, streak: 6 })));
    expect(container.querySelector("[data-today-reward]")?.getAttribute("data-today-reward")).toBe("300");
    expect(container.textContent).toContain("+1 helpline");
  });

  it.each(["a", "b", "c"] as const)("%s: done today names tomorrow", async (variant) => {
    const { container } = await strip(variant, member(rewards({ matchdays: 3, counted: true, streak: 3 })));
    expect(container.querySelector("[data-today-open]")?.getAttribute("data-today-phase")).toBe("done");
    expect(container.textContent).toContain(variant === "b" ? "Tomorrow: Matchday 4" : "Matchday\u00A03 done");
    expect(container.textContent).toContain("Tomorrow");
  });

  it.each(["a", "b", "c"] as const)("%s: a streak bonus tomorrow is named", async (variant) => {
    const { container } = await strip(variant, member(rewards({ matchdays: 6, counted: true, streak: 6, goal: { kind: "streak", days: 7, coins: 300, helplines: 1, inDays: 1 } })));
    expect(container.textContent).toContain("7-day streak bonus");
    expect(container.textContent).toContain("Tomorrow");
    expect(container.querySelector("[data-today-reward]")?.getAttribute("data-today-reward")).toBe("300");
  });

  it.each(["a", "b", "c"] as const)("%s: guest is asked to sign up to keep it", async (variant) => {
    const { container } = await strip(variant, buildTodayModel({ isGuest: true, rewards: null, fallbackStreak: null, dailyDone: 0, dailyTotal: 8 }));
    expect(container.textContent).toContain("Sign up to keep your progress");
    expect(container.querySelector("[data-today-streak]")).toBeNull();
  });

  it.each(["a", "b", "c"] as const)("%s: all dailies done", async (variant) => {
    const { container } = await strip(variant, member(rewards({ matchdays: 10, counted: true, streak: 9, games: 6 }), 8));
    expect(container.querySelector("[data-today-dailies]")?.textContent).toBe("Dailies 8/8");
    expect(container.querySelector("[data-today-games]")?.textContent).toBe("First-play bonus 6/6");
  });

  it("a: with a streak sheet, the flame is its own button beside the details trigger (not inside it)", async () => {
    const { TodayStrip } = await import("../today/TodayStrip");
    const onStreak = vi.fn();
    const { container } = render(<TodayStrip variant="a" model={member(rewards({ matchdays: 2, counted: false, streak: 2, freezes: 1 }))} onStreak={onStreak} />);
    const flame = container.querySelector<HTMLButtonElement>("button[data-today-streak-open]")!;
    const trigger = container.querySelector("[data-today-open]")!;
    expect(flame.querySelector("[data-today-streak]")).not.toBeNull();
    expect(trigger.contains(flame) || flame.contains(trigger)).toBe(false);
    expect(trigger.querySelector("button")).toBeNull();
    fireEvent.click(flame);
    expect(onStreak).toHaveBeenCalledWith(flame);
  });

  it("streak 0 reads 'No streak yet' and shows no freeze", async () => {
    const { container } = await strip("c", member(rewards({ matchdays: 4, counted: false, streak: 0 })));
    expect(container.textContent).toContain("No streak yet");
    expect(container.querySelector("[data-today-freezes]")).toBeNull();
  });
});

describe("Today details", () => {
  const details = async (model: ReturnType<typeof member>, countdownClassName?: string) => {
    const { TodayDetails } = await import("../today/TodayParts");
    return render(<TodayDetails model={model} countdown="04:59:03" countdownClassName={countdownClassName} />);
  };

  it("one row per reward with the single next reward, no paragraphs until 'How it works' is opened", async () => {
    const { container } = await details(member(rewards({ matchdays: 2, counted: false, streak: 2, freezes: 1 })));
    const rows = [...container.querySelectorAll("[data-today-row]")].map((row) => row.getAttribute("data-today-row"));
    expect(rows).toEqual(["matchday", "streak", "games", "dailies"]);
    const row = (name: string) => container.querySelector(`[data-today-row="${name}"]`)!.textContent;
    expect(row("matchday")).toMatch(/Matchday 2\/7.*Today.*\+100/);
    expect(row("streak")).toMatch(/^2-day streak.*1\/3.*Next: 3 days.*\+100$/);
    expect(container.querySelector("[data-today-freezes]")).not.toBeNull();
    expect(row("games")).toMatch(/First-play bonus 0\/6.*\+75per new game/);
    expect(row("dailies")).toBe("Dailies 0/8");
    expect(container.querySelectorAll("[data-today-row] [data-today-reward]")).toHaveLength(2);
    const how = container.querySelector<HTMLDetailsElement>("details[data-today-how]")!;
    expect(how.open).toBe(false);
    expect(how.textContent).toContain("never sends you back to Matchday 1");
    expect(how.textContent).toContain("used automatically on a missed day");
    fireEvent.click(how.querySelector("summary")!);
    expect(how.open).toBe(true);
  });

  it("the streak row opens the streak sheet when one is mounted", async () => {
    const { TodayDetails } = await import("../today/TodayParts");
    const onStreak = vi.fn();
    const { container } = render(<TodayDetails model={member(rewards({ matchdays: 2, counted: false, streak: 2, freezes: 1 }))} countdown="04:59:03" onStreak={onStreak} />);
    fireEvent.click(container.querySelector('[data-today-row="streak"] button[data-today-streak-open]')!);
    expect(onStreak).toHaveBeenCalled();
  });

  it("done today: the chip names tomorrow; the countdown hides where the strip shows it", async () => {
    const { container } = await details(member(rewards({ matchdays: 3, counted: true, streak: 3 })), "md:hidden");
    expect(container.querySelector('[data-today-row="matchday"]')?.textContent).toMatch(/Matchday 3\/7.*Tomorrow.*\+100/);
    expect(container.querySelector("[data-today-countdown]")?.className).toContain("md:hidden");
  });

  it("guest: the Matchday row and Sign up, no streak, games or dailies", async () => {
    const { container } = await details(buildTodayModel({ isGuest: true, rewards: null, fallbackStreak: null, dailyDone: 0, dailyTotal: 8 }));
    expect([...container.querySelectorAll("[data-today-row]")].map((row) => row.getAttribute("data-today-row"))).toEqual(["matchday"]);
    expect(container.textContent).toContain("Sign up to keep your progress");
  });
});
