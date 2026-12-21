import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { expectedUserHeaders, isAccountMismatch } from "@/lib/auth/expectedUser";
import { timeoutSignal } from "@/lib/timeoutSignal";

/** Season 3 Matchday and daily rewards (backend `src/modules/rewards`). Members only; `{ enabled: false }` while off. */
export type RewardReceiptKind = "first_finish" | "matchday" | "streak" | "streak_30" | "debut";

export interface RewardReceipt {
  kind: RewardReceiptKind;
  coins: number;
  game: string | null;
  /** `daily`: a streak receipt that is the day's own coins (not a milestone mark). `kind: "ranked_game"`: a ranked game's flat pay. */
  detail: { base?: number; bonus?: number; kind?: string; step?: number; number?: number; days?: number; daily?: boolean; topUp?: boolean };
}

/** What one finish did for the daily streak (null: it did not count for it). */
export interface FinishStreak {
  day: string; days: number; extended: boolean; milestone: number | null; freezeEarned: boolean;
  /** What that streak day paid (absent on a backend from before the streak paid by the day). */
  coins?: number;
}

/**
 * The streak's coins: what today's Longshot pays (or paid, once done), the streak length that day makes, the next
 * length that pays more (null at the top) and the whole ladder.
 */
export interface StreakPay {
  today: number;
  todayDays: number;
  next: { days: number; coins: number; inDays: number } | null;
  tiers: Array<{ from: number; coins: number }>;
}

export type StreakDayState = "win" | "freeze" | "repair" | "missed" | "today" | "pending" | "future" | "before";

/** The daily streak: complete today’s Sky Shot. Backend `streak.service.ts`. */
export interface StreakState {
  rule: "win" | "play" | "sky_shot";
  /** The player's streak day now (local date). */
  today?: string;
  days: number;
  countedToday: boolean;
  best: number;
  freezes: number;
  freezesMax: number;
  freezeCoins: number;
  todayEndsAt: string;
  week: Array<{ day: string; state: StreakDayState }>;
  saved: { days: string[]; freezesLeft: number } | null;
  lost: { days: number; lostDay: string; canRepair: boolean; pending: boolean; repairCoins: number; repairUntil: string } | null;
  nextCelebration: number;
  /** Absent on a backend from before the streak paid by the day. */
  pay?: StreakPay;
  /** @deprecated Milestones no longer pay coins. */
  milestones: Array<{ days: number; coins: number; paid: boolean }>;
  /** @deprecated */
  every: { days: number; coins: number };
}

/** The daily-streak block as this client knows it (an older backend sends a smaller one: show nothing new then). */
export function isStreakState(streak: Partial<StreakState> | null | undefined): streak is StreakState {
  return Boolean(streak && Array.isArray(streak.week) && typeof streak.freezeCoins === "number" && typeof streak.todayEndsAt === "string");
}

export interface FinishRewards {
  source: string;
  ref: string;
  game: string;
  outcome: "counted" | "replay" | "capped" | "not_eligible";
  reason: string | null;
  coins: number;
  matchday: { day: string; number: number; step: number; isNew: boolean } | null;
  streak?: FinishStreak | null;
  receipts: RewardReceipt[];
}

export type NextGoal =
  | { kind: "placement"; left: number }
  /** Today's Longshot is not done: what completing it pays and the streak length it makes. */
  | { kind: "streak_today"; days: number; coins: number }
  /** Today is done: the next streak length that pays more, and the days to it. */
  | { kind: "streak_next"; days: number; coins: number; inDays: number }
  /** At the top of the ladder: tomorrow pays the same again. */
  | { kind: "streak_keep"; days: number; coins: number }
  /** A backend from before the streak paid by the day (shown as nothing). */
  | { kind: "matchday_today" | "calendar" | "streak"; coins: number };

export interface RewardsState {
  enabled: true;
  timeZone: string;
  zoneSource: string;
  zoneChangeFrom: string | null;
  today: { day: string; counted: boolean; utcDay: string; gamesCounted: number; gamesCap: number; dailiesCounted: number; dailiesCap: number; coins: number };
  calendar: { matchdays: number; steps: Array<{ step: number; coins: number; done: boolean; today: boolean }> };
  streak: StreakState;
  debut: { unlocked: boolean; at: string | null };
  finish: FinishRewards | null;
  nextGoal: NextGoal;
}

export interface FinishKey {
  source: string;
  ref: string;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) return null;
  const response = await fetch(`${API_BASE_URL}/api/v1/rewards${path}`, {
    ...init,
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    signal: timeoutSignal(10_000),
  });
  if (!response.ok) return null;
  return (await response.json()) as T;
}

/** The answer when the signed-in session is not the account the rewards were asked for (never cached or shown). */
export const ACCOUNT_MISMATCH = "account_mismatch" as const;

/**
 * `owner`'s rewards (null when off, signed out or unreachable); with `finish`, what that finish counted for. The server
 * refuses (409) when the session signing the request is another account: two players of one match share the finish
 * ref, so a reply for the other account must never be taken as this one's.
 */
export async function fetchRewards(finish: FinishKey | undefined, owner: string): Promise<RewardsState | null | typeof ACCOUNT_MISMATCH> {
  const query = finish ? `?source=${encodeURIComponent(finish.source)}&ref=${encodeURIComponent(finish.ref)}` : "";
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) return null;
  const response = await fetch(`${API_BASE_URL}/api/v1/rewards/me${query}`, {
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...expectedUserHeaders(owner) },
    signal: timeoutSignal(10_000),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { code?: string; error?: { code?: string } } | null;
    return isAccountMismatch(response.status, body?.error?.code ?? body?.code) ? ACCOUNT_MISMATCH : null;
  }
  const state = (await response.json()) as RewardsState | { enabled: false };
  return state.enabled ? state : null;
}

export interface GuestTray { matchday: boolean; debut: boolean; coins: number; cap: number; claimed: boolean }

/** A guest session's tray (what signing up keeps); null when off, unknown or unreachable. */
export async function fetchGuestTray(guestToken: string): Promise<GuestTray | null> {
  const response = await fetch(`${API_BASE_URL}/api/v1/rewards/guest-tray`, {
    headers: { Accept: "application/json", "x-guest-token": guestToken },
    signal: timeoutSignal(10_000),
  }).catch(() => null);
  if (!response?.ok) return null;
  const tray = (await response.json().catch(() => null)) as GuestTray | { enabled: false } | null;
  return tray && "matchday" in tray ? tray : null;
}

export class StreakPurchaseError extends Error {
  /** `status`: the HTTP status, 0 when no response came back. */
  constructor(public readonly code: string, public readonly status = 0) { super(code); }
}

async function purchase(path: string, body: Record<string, string>): Promise<{ state: StreakState; coins: number }> {
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) throw new StreakPurchaseError("signed_out");
  const response = await fetch(`${API_BASE_URL}/api/v1/rewards${path}`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
    signal: timeoutSignal(10_000),
  });
  const json = (await response.json().catch(() => null)) as { state?: StreakState; coins?: number; error?: { code?: string }; code?: string } | null;
  if (!response.ok || !json?.state) throw new StreakPurchaseError(json?.error?.code ?? json?.code ?? "failed", response.status);
  return { state: json.state, coins: json.coins ?? 0 };
}

/** Buys one streak freeze with coins. `requestId`: one per purchase intent, so a retry never charges twice. */
/** `expectedUserId`: the account the intent belongs to; the server refuses (409 account_mismatch) if another is signed in. */
export const buyStreakFreeze = (requestId: string, expectedUserId: string) => purchase("/streak/freeze", { requestId, expectedUserId });
/** Repairs the lost streak it was offered for. */
export const repairStreak = (requestId: string, lostDay: string, expectedUserId: string) => purchase("/streak/repair", { requestId, lostDay, expectedUserId });

/** Reports the browser's zone (the server takes the first one at once, then one change per 30 days). */
export async function reportTimeZone(timeZone: string): Promise<void> {
  await call("/time-zone", { method: "POST", body: JSON.stringify({ timeZone }) });
}
