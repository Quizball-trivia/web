import type { RewardsState } from "@/features/rewards/rewards.api";

/** What the Play page's one "Today" element shows, from the rewards state, today's dailies and who is looking. */
export interface Reward {
  coins: number;
  helplines: number;
}

export interface MatchdayStep extends Reward {
  step: number;
  done: boolean;
  /** Ticked today. */
  today: boolean;
}

export type TodayPhase =
  /** Today's Matchday is still to play. */
  | "open"
  /** Today's Matchday is ticked; the next reward is tomorrow's. */
  | "done"
  /** Signed out: a preview of Matchday 1 and "sign up to keep it". */
  | "guest"
  /** A member whose rewards are off or still loading: streak + dailies only. */
  | "basic";

export interface TodayModel {
  phase: TodayPhase;
  /** The 7 calendar steps (a guest sees a fresh calendar). Empty in "basic". */
  steps: MatchdayStep[];
  /** Steps ticked in this cycle (0..7). */
  ticked: number;
  /** "open"/"guest": the step today's game ticks; "done": the step ticked today. */
  step: number;
  /** "open"/"guest": what today's step pays. "done": the next reward, tomorrow. */
  reward: Reward;
  /** "done" only: what tomorrow brings, a calendar step or a streak bonus. */
  tomorrow: { kind: "step"; step: number } | { kind: "streak"; days: number } | null;
  /** Null for guests or until it loads. */
  streak: number | null;
  freezes: { count: number; max: number } | null;
  /** The daily streak's own state today (it needs an online win; the Matchday doesn't): won, still open, or lost. */
  streakToday: "won" | "open" | "lost" | null;
  streakRule?: "win" | "play";
  /** This season's streak bonuses (members with rewards only). */
  milestones: Array<{ days: number; coins: number; helplines: number; paid: boolean }>;
  every: { days: number; coins: number } | null;
  /** The next streak bonus still to reach: the first unpaid milestone ahead, else the next "every N days". */
  nextBonus: { days: number; coins: number; helplines: number } | null;
  dailies: { done: number; total: number; allDone: boolean };
  /** Coins for the first finish of each game today; null when unknown. */
  games: { paid: number; cap: number; allPaid: boolean } | null;
}

export const MATCHDAY_STEPS = 7;
/** The calendar a guest's first Matchday would start (backend `CALENDAR_COINS`, helpline on step 7). */
const FRESH_CALENDAR: MatchdayStep[] = [100, 100, 100, 100, 125, 150, 300].map((coins, i) => ({
  step: i + 1, coins, helplines: i + 1 === MATCHDAY_STEPS ? 1 : 0, done: false, today: false,
}));
/** What the first finish of a new game pays before a good-result bonus (backend `FIRST_FINISH.base`). */
export const NEW_GAME_COINS = 75;

export function buildTodayModel(input: {
  isGuest: boolean;
  rewards: RewardsState | null;
  /** The legacy daily streak, used while the rewards state is missing. */
  fallbackStreak: number | null;
  dailyDone: number;
  dailyTotal: number;
}): TodayModel {
  const { isGuest, rewards, dailyTotal } = input;
  const dailyDone = isGuest ? 0 : input.dailyDone;
  const dailies = { done: dailyDone, total: dailyTotal, allDone: !isGuest && dailyTotal > 0 && dailyDone >= dailyTotal };

  if (isGuest) {
    const first = FRESH_CALENDAR[0];
    return { phase: "guest", steps: FRESH_CALENDAR, ticked: 0, step: 1, reward: { coins: first.coins, helplines: first.helplines }, tomorrow: null, streak: null, freezes: null, streakToday: null, milestones: [], every: null, nextBonus: null, dailies, games: null };
  }
  if (!rewards) {
    return { phase: "basic", steps: [], ticked: 0, step: 0, reward: { coins: 0, helplines: 0 }, tomorrow: null, streak: input.fallbackStreak, freezes: null, streakToday: null, milestones: [], every: null, nextBonus: null, dailies, games: null };
  }

  const steps = rewards.calendar.steps.map((s) => ({ step: s.step, coins: s.coins, helplines: s.helplines, done: s.done, today: s.today }));
  const ticked = steps.filter((s) => s.done).length;
  const streak = rewards.streak.days;
  // Shown again now freezes are bought in the store (owner 12-03 reverses the 11-30 / 12-01 "don't show" call).
  const freezes = { count: rewards.streak.freezes, max: rewards.streak.freezesMax };
  const streakToday: TodayModel["streakToday"] = rewards.streak.countedToday ? "won" : rewards.streak.days > 0 ? "open" : rewards.streak.lost ? "lost" : "open";
  const games = { paid: rewards.today.gamesCounted, cap: rewards.today.gamesCap, allPaid: rewards.today.gamesCounted >= rewards.today.gamesCap };
  const nextBonus = nextStreakBonus(streak, rewards.streak.milestones, rewards.streak.every);
  const base = { steps, ticked, streak, freezes, streakToday, streakRule: rewards.streak.rule, milestones: rewards.streak.milestones, every: rewards.streak.every, nextBonus, dailies, games };

  if (!rewards.today.counted) {
    // The first unticked step; a finished cycle (all 7 ticked on an earlier day) starts again at 1.
    const open = steps.find((s) => !s.done) ?? steps[0];
    return { ...base, phase: "open", step: open.step, reward: { coins: open.coins, helplines: open.helplines }, tomorrow: null };
  }

  const todayStep = steps.find((s) => s.today)?.step ?? Math.max(1, ticked);
  const goal = rewards.nextGoal;
  if (goal.kind === "streak") {
    return { ...base, phase: "done", step: todayStep, reward: { coins: goal.coins, helplines: goal.helplines }, tomorrow: { kind: "streak", days: goal.days } };
  }
  const nextStep = (todayStep % MATCHDAY_STEPS) + 1;
  const next = goal.kind === "calendar" ? { step: goal.step, coins: goal.coins, helplines: goal.helplines } : steps.find((s) => s.step === nextStep) ?? steps[0];
  return { ...base, phase: "done", step: todayStep, reward: { coins: next.coins, helplines: next.helplines }, tomorrow: { kind: "step", step: next.step } };
}

function nextStreakBonus(streak: number, milestones: TodayModel["milestones"], every: TodayModel["every"]): TodayModel["nextBonus"] {
  const milestone = milestones.filter((m) => !m.paid && m.days > streak).sort((a, b) => a.days - b.days)[0];
  if (milestone) return { days: milestone.days, coins: milestone.coins, helplines: milestone.helplines };
  if (!every || every.days <= 0) return null;
  return { days: (Math.floor(streak / every.days) + 1) * every.days, coins: every.coins, helplines: 0 };
}

/** Which "Today" design the Play page shows: A by default, B and C kept for comparison (`?today=a|b|c`). */
export type TodayVariant = "a" | "b" | "c";

export function parseTodayVariant(value: string | null): TodayVariant | "off" | null {
  if (value === "a" || value === "b" || value === "c") return value;
  if (value === "off" || value === "current" || value === "default") return "off";
  return null;
}
