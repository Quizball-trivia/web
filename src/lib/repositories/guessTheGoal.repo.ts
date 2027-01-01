import { API_BASE_URL } from "@/lib/config";
import { notifyFinish } from "@/features/rewards/finishEvents";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { timeoutSignal } from "@/lib/timeoutSignal";
import { GUEST_TOKEN_HEADER, forgetGuestToken, getGuestToken } from "@/lib/guest/guestSession";
import { useAuthStore } from "@/stores/auth.store";

/**
 * Guess the Goal (server-authoritative mini-game) API client.
 *
 * Hand-typed rather than OpenAPI-generated, mirroring
 * backend-node/src/modules/guess-the-goal/guess-the-goal.service.ts exactly.
 * The server never sends the correct option or the goal's identity before a
 * guess; player ids in the diagram are anonymized (p1..pN).
 */

export interface GgtI18nText {
  en: string;
  ka?: string | null;
  es?: string | null;
  tr?: string | null;
  ru?: string | null;
  pt?: string | null;
  de?: string | null;
  fr?: string | null;
  it?: string | null;
  id?: string | null;
  ar?: string | null;
  el?: string | null;
}

export interface GgtPlayer {
  id: string;
  team: "attack" | "defense" | "keeper";
  at: [number, number];
}

export interface GgtStep {
  kind: "pass" | "carry" | "run" | "shot";
  player: string;
  to: [number, number];
  via?: [number, number];
  loft?: number;
  /** Of the shot, when the goal knows it. */
  strike?: "foot" | "volley" | "header" | "bicycle" | "freekick" | "chip";
  withPrev?: boolean;
  duration: number;
}

export interface GgtOption {
  id: string;
  text: GgtI18nText;
}

export interface GgtSession {
  session_id: string;
  state: "active" | "guessed";
  server_now: string;
  started_at: string;
  grace_ms: number;
  /** Seconds of play over which the score decays MAX→MIN — mirrors the
   *  server's decay so the client preview can't drift from settlement.
   *  Optional for rolling deploys against an older backend. */
  full_points_seconds?: number;
  max_points: number;
  min_points: number;
  goal: {
    difficulty: string;
    players: GgtPlayer[];
    steps: GgtStep[];
    options: GgtOption[];
    main_moves: number;
    duration_seconds: number;
  };
  bonus?: { question: GgtI18nText; options: GgtOption[] };
  /** Present when state = 'guessed': the settled reveal, so a refresh
   *  mid-session restores title/fact/points/video. */
  outcome?: GgtGuessOutcome;
  guess_option_id?: string;
  progress: { solved: number; total: number };
}

export interface GgtAwards {
  first_solve: boolean;
  coins: number;
  xp: number;
  daily_cap_reached: boolean;
  wallet_coins: number | null;
  total_xp: number | null;
}

export interface GgtGuessOutcome {
  correct: boolean;
  correct_option_id: string;
  points: number;
  revealed_moves: number;
  title: GgtI18nText;
  fun_fact: GgtI18nText | null;
  /** Real footage — the server only sends this AFTER the guess. */
  video_url: string | null;
  /** Verified goal window in the upload; the embed plays exactly this range. */
  clip_start_s?: number | null;
  clip_end_s?: number | null;
  bonus?: { question: GgtI18nText; options: GgtOption[] };
  awards: GgtAwards;
  session_state: "guessed" | "complete";
}

export interface GgtBonusOutcome {
  correct: boolean;
  correct_option_id: string;
  bonus_points: number;
  awards: GgtAwards;
}

export interface GgtStats {
  solved: number;
  total: number;
  /** Optional for rolling deploys against an older backend. */
  pool_exhausted?: boolean;
  coins_today: number;
  daily_coin_cap: number;
  /** Optional for rolling deploys against an older backend. */
  goals_today?: number;
  daily_goal_limit?: number;
  daily_limit_reached?: boolean;
  daily_max_coins?: number;
}

export interface GgtGalleryGoal {
  title: GgtI18nText;
  year: number;
  difficulty: string;
  points: number;
  bonus_correct: boolean | null;
  video_url: string | null;
  solved_at: string;
  /** Live choreography for the collection's board replay — solved goals only,
   *  so nothing here is still a secret. Optional for rolling deploys. */
  players?: GgtPlayer[];
  steps?: GgtStep[];
  clip_start_s?: number | null;
  clip_end_s?: number | null;
}

export interface GgtGallery {
  solved: number;
  total: number;
  /** Optional for rolling deploys against an older backend. */
  pool_exhausted?: boolean;
  coins_earned: number;
  xp_earned: number;
  daily_coin_cap: number;
  coins_today: number;
  /** Optional for rolling deploys against an older backend. */
  goals_today?: number;
  daily_goal_limit?: number;
  daily_limit_reached?: boolean;
  /** Solved goals only — unsolved goals exist solely as per-difficulty counts
   *  in `locked` (their titles are the quiz answers). */
  goals: GgtGalleryGoal[];
  locked: Record<string, number>;
}

export class GuessTheGoalApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    /** Machine code from the error body's details (e.g. GGT_DAILY_LIMIT_REACHED). */
    public readonly code: string | null = null
  ) {
    super(message);
    this.name = "GuessTheGoalApiError";
  }
}

/** `guestLocale`: a signed-out visitor plays as the site-wide guest session (minted on first play). */
async function call<T>(path: string, method: "GET" | "POST" | "DELETE", body?: unknown, guestLocale?: string, retried = false): Promise<T> {
  const headers = new Headers({ "Content-Type": "application/json" });
  const token = await getSupabaseAccessToken();
  let guestToken: string | null = null;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  else if (guestLocale !== undefined) {
    // A signed-in player whose session can't be read right now must not quietly become a guest.
    if (useAuthStore.getState().status === "authenticated") throw new GuessTheGoalApiError("session_unavailable", 0);
    guestToken = await getGuestToken(guestLocale);
    headers.set(GUEST_TOKEN_HEADER, guestToken);
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "include",
    // A timeout surfaces as a non-GuessTheGoalApiError, i.e. "maybe
    // committed" — the caller reconciles via GET current or a same-option
    // retry (mutations replay their stored result server-side).
    signal: timeoutSignal(15_000),
  });
  if (response.status === 401 && guestToken) {
    // An expired guest session: drop it and try once with a fresh one.
    forgetGuestToken(guestToken);
    if (!retried) return call<T>(path, method, body, guestLocale, true);
  }
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (payload as { message?: string; error?: { message?: string } } | null)?.message
      ?? (payload as { error?: { message?: string } } | null)?.error?.message
      ?? `Request failed (${response.status})`;
    const code =
      (payload as { details?: { code?: string } } | null)?.details?.code ?? null;
    throw new GuessTheGoalApiError(message, response.status, code);
  }
  return payload as T;
}

export const guessTheGoalApi = {
  start(clientNonce: string): Promise<GgtSession> {
    return call("/api/v1/guess-the-goal/sessions", "POST", { client_nonce: clientNonce });
  },

  /** Returns null when there is no open session (404). */
  async current(): Promise<GgtSession | null> {
    try {
      return await call<GgtSession>("/api/v1/guess-the-goal/sessions/current", "GET");
    } catch (error) {
      if (error instanceof GuessTheGoalApiError && error.status === 404) return null;
      throw error;
    }
  },

  async guess(sessionId: string, optionId: string): Promise<GgtGuessOutcome> {
    const outcome = await call<GgtGuessOutcome>(`/api/v1/guess-the-goal/sessions/${sessionId}/guess`, "POST", {
      option_id: optionId,
    });
    // The rewards sheet waits for a bonus question to be answered.
    if (outcome.session_state === "complete") notifyFinish({ source: "ggt", ref: sessionId });
    return outcome;
  },

  async bonus(sessionId: string, optionId: string): Promise<GgtBonusOutcome> {
    const outcome = await call<GgtBonusOutcome>(`/api/v1/guess-the-goal/sessions/${sessionId}/bonus`, "POST", {
      option_id: optionId,
    });
    notifyFinish({ source: "ggt", ref: sessionId });
    return outcome;
  },

  devResetToday(): Promise<{ removed: number }> {
    return call("/api/v1/guess-the-goal/dev/reset-today", "DELETE");
  },

  /** Admin-only: the full published pool (boards + clips) for content review. */
  devAllGoals(): Promise<{
    goals: Array<{
      title: GgtI18nText;
      year: number;
      difficulty: string;
      featured_rank: number | null;
      video_url: string | null;
      players?: GgtPlayer[];
      steps?: GgtStep[];
    }>;
  }> {
    return call("/api/v1/guess-the-goal/dev/all-goals", "GET");
  },

  stats(): Promise<GgtStats> {
    return call("/api/v1/guess-the-goal/stats", "GET");
  },

  gallery(): Promise<GgtGallery> {
    return call("/api/v1/guess-the-goal/gallery", "GET");
  },
};

/** The same game for a signed-out visitor: played as the guest session, no rewards, no dev levers. */
export function guessTheGoalGuestApi(locale: string) {
  return {
    start(clientNonce: string): Promise<GgtSession> {
      return call("/api/v1/guess-the-goal/sessions", "POST", { client_nonce: clientNonce }, locale);
    },
    async current(): Promise<GgtSession | null> {
      try {
        return await call<GgtSession>("/api/v1/guess-the-goal/sessions/current", "GET", undefined, locale);
      } catch (error) {
        if (error instanceof GuessTheGoalApiError && error.status === 404) return null;
        throw error;
      }
    },
    guess(sessionId: string, optionId: string): Promise<GgtGuessOutcome> {
      return call(`/api/v1/guess-the-goal/sessions/${sessionId}/guess`, "POST", { option_id: optionId }, locale);
    },
    bonus(sessionId: string, optionId: string): Promise<GgtBonusOutcome> {
      return call(`/api/v1/guess-the-goal/sessions/${sessionId}/bonus`, "POST", { option_id: optionId }, locale);
    },
    gallery(): Promise<GgtGallery> {
      return call("/api/v1/guess-the-goal/gallery", "GET", undefined, locale);
    },
  };
}
