import { trackEvent } from "@/lib/posthog";
import { trackGoogleEvent } from "./google-analytics";

/**
 * Public (signed-out) games funnel: homepage → game page → practice start →
 * completion → registration. Mode ids are the manifest's stable ids, never
 * translated display text, so locales roll up into one report.
 */
export type PublicSurface = "hub" | "public_home" | "public_game" | "daily_collection" | "game_result";
type Access = "guest" | "member";

export const trackGameCardClick = (p: { modeId: string; surface: PublicSurface; group: string; destination: string }) => {
  trackGoogleEvent("game_card_click", { mode_id: p.modeId, source_surface: p.surface });
  trackEvent("game_card_click", { mode_id: p.modeId, source_surface: p.surface, card_group: p.group, destination: p.destination });
};
export const trackGameView = (p: { modeId: string; locale: string; access: Access }) => {
  trackGoogleEvent("game_view", { mode_id: p.modeId, access_type: p.access });
  trackEvent("game_view", { mode_id: p.modeId, locale: p.locale, access_type: p.access, surface: "public" });
};
export type SessionKind = "training" | "sample" | "bot_match" | "full_game";
/** "Play now" on a public multiplayer page: the visitor leaves for a live bot match in the app. */
export const trackPlayNowClick = (p: { modeId: string; access: Access; destination: string }) => {
  trackGoogleEvent("play_now_click", { mode_id: p.modeId, access_type: p.access });
  trackEvent("play_now_click", { mode_id: p.modeId, access_type: p.access, source_surface: "public_game", destination: p.destination });
};
export const trackGameStart = (p: { modeId: string; access: Access; sessionId: string; sessionKind: SessionKind; surface?: "public_game" | "app" }) => {
  const fields = { mode_id: p.modeId, access_type: p.access, source_surface: p.surface ?? "public_game", session_kind: p.sessionKind } as const;
  trackGoogleEvent("game_start", fields);
  trackEvent("game_start", { ...fields, game_session_id: p.sessionId });
};
/** What a public-page engine reports when a round ends; the coin sneak peeks add the settlement. */
export type EngineEventDetail = { score?: number; outcome?: "cashed" | "lost"; stake?: number; payout?: number; balance?: number };
export const trackGameComplete = (p: { modeId: string; sessionId: string; durationMs: number; sessionKind: SessionKind } & EngineEventDetail) => {
  trackGoogleEvent("game_complete", { mode_id: p.modeId, session_kind: p.sessionKind, game_duration_ms: p.durationMs });
  trackEvent("game_complete", { mode_id: p.modeId, game_session_id: p.sessionId, outcome: p.outcome ?? "completed", score: p.score ?? null, stake_coins: p.stake ?? null, payout_coins: p.payout ?? null, practice_balance: p.balance ?? null, active_duration_ms: p.durationMs, session_kind: p.sessionKind });
};
export const trackGameExit = (p: { modeId: string; sessionId: string; sessionKind: SessionKind; stage: "playing" | "results"; durationMs: number }) => {
  trackGoogleEvent("game_exit", { mode_id: p.modeId, session_kind: p.sessionKind, exit_stage: p.stage, game_duration_ms: p.durationMs });
  trackEvent("game_exit", { mode_id: p.modeId, game_session_id: p.sessionId, session_kind: p.sessionKind, exit_stage: p.stage, active_duration_ms: p.durationMs });
};
export const trackGameReplay = (p: { modeId: string; previousSessionId: string }) => {
  trackGoogleEvent("game_replay", { mode_id: p.modeId });
  trackEvent("game_replay", { mode_id: p.modeId, previous_session_id: p.previousSessionId });
};
export const trackSignupPromptView = (p: { modeId?: string; placement: string; destination: string }) => {
  trackGoogleEvent("signup_prompt_view", { mode_id: p.modeId });
  trackEvent("signup_prompt_view", { mode_id: p.modeId ?? null, placement: p.placement, intended_destination: p.destination });
};
export const trackGamesSignupClick = (p: { modeId?: string; page: string; placement: string; destination: string }) => {
  trackGoogleEvent("games_signup_click", { mode_id: p.modeId });
  trackEvent("games_signup_click", { mode_id: p.modeId ?? null, originating_page: p.page, prompt_placement: p.placement, intended_destination: p.destination });
};
export const trackPublicGameError = (p: { modeId: string; category: string; stage: string }) =>
  trackEvent("public_game_error", { mode_id: p.modeId, error_category: p.category, stage: p.stage });
