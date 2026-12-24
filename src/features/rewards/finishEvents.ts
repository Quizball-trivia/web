import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import type { FinishKey } from "./rewards.api";

/**
 * A finished game the server may have counted for the Season 3 rewards: the reward host asks what it counted for.
 * Fired by the API clients (daily games, Buscaminas, Draft, Guess the Goal) and the host's socket listeners (ranked,
 * Tic Tac Toe, Auction); the server decides whether anything counted.
 */
export const FINISH_EVENT = "quizball:finish";

export function notifyFinish(key: FinishKey): void {
  if (!SEASON_3_ENABLED || typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<FinishKey>(FINISH_EVENT, { detail: key }));
}

/** The rewards source a daily-game API base speaks for (the backend's finish source). */
const DAILY_SOURCES: Record<string, string> = {
  "/api/v1/sky-shot": "sky_shot",
  "/api/v1/pistas": "pistas",
  "/api/v1/ultimo": "ultimo",
  "/api/v1/shared-player": "shared_player",
  "/api/v1/dato-falso": "dato_falso",
  "/api/v1/conexiones": "conexiones",
  "/api/v1/name-chain": "name_chain",
  "/api/v1/tenable": "tenable_daily",
  "/api/v1/darts501": "darts501_daily",
  "/api/v1/minuto": "minuto",
  "/api/v1/football-race": "football_race",
  "/api/v1/grid-daily": "grid_daily",
  "/api/v1/codenames": "codenames_daily",
  "/api/v1/codenames/words/daily": "codenames_daily",
  "/api/v1/buscaminas": "buscaminas",
};

export function finishSourceFor(base: string, path: string): string | null {
  if (base === "/api/v1/draft") {
    if (path.startsWith("/play/free")) return "draft_free";
    const variant = /^\/([a-z]+)\//.exec(path)?.[1];
    return variant && variant !== "play" ? `draft_${variant}` : null;
  }
  return DAILY_SOURCES[base] ?? null;
}

/** Runs seen in this page, and whether they were finished: only a run seen unfinished and then finished notifies. */
const seen = new Map<string, boolean>();

/**
 * Called with every successful daily-game response: a run this page saw unfinished and now sees finished (a move, or
 * a clock that ran out) is a finish. Buscaminas' daily run finishes at `dailyDone` (extended rounds may follow).
 */
export function observeRunResponse(base: string, path: string, payload: unknown): void {
  if (!SEASON_3_ENABLED) return;
  const source = finishSourceFor(base, path);
  const envelope = payload as { run?: { id?: unknown } | null; state?: { done?: unknown; dailyDone?: unknown; ranked?: unknown } | null } | null;
  const runId = envelope?.run?.id;
  const state = envelope?.state;
  if (!source || typeof runId !== "string" || !state) return;
  const finished = Boolean(state.dailyDone ?? state.done);
  const before = seen.get(runId);
  seen.set(runId, finished);
  // A member's practice run counts for nothing; a guest's run (closed days only) may fill the guest tray.
  const member = useAuthStore.getState().status === "authenticated";
  if (finished && before === false && (state.ranked !== false || !member)) notifyFinish({ source, ref: runId });
}

/** Tests only. */
export function resetObservedRunsForTests(): void {
  seen.clear();
}
