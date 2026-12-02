import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { timeoutSignal } from "@/lib/timeoutSignal";

/** Season 3 Matchday and daily rewards (backend `src/modules/rewards`). Members only; `{ enabled: false }` while off. */
export type RewardReceiptKind = "first_finish" | "matchday" | "streak" | "streak_30" | "debut";

export interface RewardReceipt {
  kind: RewardReceiptKind;
  coins: number;
  helplines: number;
  game: string | null;
  detail: { base?: number; bonus?: number; kind?: string; step?: number; number?: number; days?: number };
}

export interface FinishRewards {
  source: string;
  ref: string;
  game: string;
  outcome: "counted" | "replay" | "capped" | "not_eligible";
  reason: string | null;
  coins: number;
  matchday: { day: string; number: number; step: number; isNew: boolean } | null;
  receipts: RewardReceipt[];
}

export type NextGoal =
  | { kind: "placement"; left: number }
  | { kind: "matchday_today"; number: number; coins: number }
  | { kind: "calendar"; number: number; step: number; coins: number; helplines: number }
  | { kind: "streak"; days: number; coins: number; helplines: number; inDays: number };

export interface RewardsState {
  enabled: true;
  timeZone: string;
  zoneSource: string;
  zoneChangeFrom: string | null;
  today: { day: string; counted: boolean; utcDay: string; gamesCounted: number; gamesCap: number; dailiesCounted: number; dailiesCap: number; coins: number };
  calendar: { matchdays: number; steps: Array<{ step: number; coins: number; helplines: number; done: boolean; today: boolean }> };
  streak: { days: number; countedToday: boolean; freezes: number; freezesMax: number; milestones: Array<{ days: number; coins: number; helplines: number; paid: boolean }>; every: { days: number; coins: number } };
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

/** The caller's rewards (null when off, signed out or unreachable); with `finish`, what that finish counted for. */
export async function fetchRewards(finish?: FinishKey): Promise<RewardsState | null> {
  const query = finish ? `?source=${encodeURIComponent(finish.source)}&ref=${encodeURIComponent(finish.ref)}` : "";
  const state = await call<RewardsState | { enabled: false }>(`/me${query}`);
  return state && state.enabled ? state : null;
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

/** Reports the browser's zone (the server takes the first one at once, then one change per 30 days). */
export async function reportTimeZone(timeZone: string): Promise<void> {
  await call("/time-zone", { method: "POST", body: JSON.stringify({ timeZone }) });
}
