import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { guestFetch } from "@/lib/guest/guestSession";
import { timeoutSignal } from "@/lib/timeoutSignal";

/**
 * Season 3: the classic dailies are server-verified attempts (backend `daily-challenges/verified`). The session the
 * server returns carries `attempt` instead of the items with their answers; items open one at a time and every step
 * is judged on the server. Absent `attempt` = the legacy flow, played exactly as before.
 */
export interface DailyAttemptCompletion {
  challengeType: string;
  completedToday: true;
  coinsAwarded: number;
  streakBonusAwarded: number;
  dailyStreakDays: number;
  nextStreakBonusCoins: number;
  xpAwarded: number;
}

export interface DailyAttemptView {
  id: string;
  challengeType: string;
  version: number;
  state: "playing" | "finished";
  itemCount: number;
  /** The item being played; -1 before the first is opened. */
  index: number;
  /** Opened items as the player may see them (no answers); unopened ones are null. */
  items: unknown[];
  resolved: boolean[];
  /** A resolved item's answer fields (named as the legacy session named them). */
  reveals: unknown[];
  points: Array<number | null>;
  remainingMs: number | null;
  timed: boolean;
  score: number;
  run: unknown;
  result: {
    score: number;
    perfect: boolean;
    played: boolean;
    completion: DailyAttemptCompletion | null;
    rewards: { outcome: string; coins: number } | null;
  } | null;
  rewardRef: { source: string; ref: string };
}

export interface AttemptResponse {
  attempt: DailyAttemptView;
  feedback?: unknown;
  stale?: boolean;
}

export interface AttemptTransport {
  /** `onSent`: the request itself goes out now (looking up the session before it is not the question's time). */
  get(id: string, onSent?: () => void): Promise<AttemptResponse>;
  open(id: string, index: number, onSent?: () => void): Promise<AttemptResponse>;
  act(id: string, body: { index: number; version: number; action: { type: string } & Record<string, unknown> }): Promise<AttemptResponse>;
}

export class AttemptApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "AttemptApiError";
  }
}

async function memberCall<T>(path: string, method: "GET" | "POST", body?: unknown, onSent?: () => void): Promise<T> {
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) throw new AttemptApiError("session_unavailable", 401);
  onSent?.();
  const response = await fetch(`${API_BASE_URL}/api/v1/daily-challenges${path}`, {
    method,
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: timeoutSignal(15_000),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new AttemptApiError((payload as { code?: string } | null)?.code ?? `Request failed (${response.status})`, response.status);
  return payload as T;
}

export const memberAttemptTransport: AttemptTransport = {
  get: (id, onSent) => memberCall(`/attempts/${id}`, "GET", undefined, onSent),
  open: (id, index, onSent) => memberCall(`/attempts/${id}/open`, "POST", { index }, onSent),
  act: (id, body) => memberCall(`/attempts/${id}/act`, "POST", body),
};

/** The public Stat Sniper page: the same attempt, under the guest session. */
export function guestAttemptTransport(locale: string): AttemptTransport {
  const base = "/api/v1/guest/daily-challenges/attempts";
  return {
    get: (id, onSent) => guestFetch(`${base}/${id}`, { locale, onSent }),
    open: (id, index, onSent) => guestFetch(`${base}/${id}/open`, { method: "POST", body: { index }, locale, onSent }),
    act: (id, body) => guestFetch(`${base}/${id}/act`, { method: "POST", body, locale }),
  };
}

export function attemptOf(session: unknown): DailyAttemptView | null {
  const attempt = (session as { attempt?: DailyAttemptView } | null)?.attempt;
  return attempt && typeof attempt.id === "string" ? attempt : null;
}

/** When each session's attempt arrived: its `remainingMs` counts from there, not from when the game appears. */
const arrivals = new WeakMap<DailyAttemptView, number>();

export function noteAttemptArrival<T>(session: T): T {
  const attempt = attemptOf(session);
  if (attempt) noteArrival(attempt);
  return session;
}
export const noteArrival = (attempt: DailyAttemptView, at = Date.now()): void => { arrivals.set(attempt, at); };

/** Time left on the question the player had open, or null when none is open. */
export function openItemMsLeft(attempt: DailyAttemptView | null): number | null {
  if (!attempt || attempt.state !== "playing" || attempt.index < 0 || attempt.resolved[attempt.index] || attempt.remainingMs == null) return null;
  return Math.max(0, attempt.remainingMs - (Date.now() - (arrivals.get(attempt) ?? Date.now())));
}

/** Finished attempts seen in this page (the challenge page reads XP for its own bookkeeping). */
export const finishedAttempts = new Map<string, DailyAttemptView>();
