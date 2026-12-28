import { createWordDailyApi, type WordRunStateBase } from "@/features/wordgames/daily/wordDaily.api";
import { createDailyGameCall } from "@/lib/repositories/dailyGameApi";

/** A text per language; English is always there. */
export type PromptLabel = { en: string } & Partial<Record<"ka" | "es" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar", string>>;
/** The question as written in HQ. `open`: more answers fit than are stored (a judge reads the ones the list lacks). */
export interface SkyShotPrompt { kind: string; question: PromptLabel; open: boolean }
/** A settled kick (backend sky-shot.rules PublicKick): the names are only ever of a prompt this run has finished with. */
export interface SkyShotKickResult {
  prompt: SkyShotPrompt | null; found: string | null; tier: number | null; points: number; total: number | null;
  obvious: string | null; rarest: string[] | null;
}
/** Server-held run state (backend sky-shot.rules PublicRunState): never an accepted name of an open prompt. */
export interface SkyShotState extends WordRunStateBase {
  kick: number; totalKicks: number; kickMs: number; tierPoints: number[]; maxScore: number;
  prompt: SkyShotPrompt | null; lockedUntil: string | null; attempt: number;
  last: { n: number; kind: "ok" | "wrong" | "used" | "unsure"; text: string } | null;
  settled: (SkyShotKickResult & { reason: "found" | "time" }) | null;
  results: SkyShotKickResult[];
  /** Answers looked up while the player plays on; `points`: what a right one brought. Absent on an older server. */
  checks?: SkyShotCheck[];
}
export interface SkyShotCheck { kick: number; text: string; status: "waiting" | "yes" | "no" | "unsure"; points: number }
export type SkyShotResult = "ok" | "wrong" | "used" | "unsure" | "locked" | "late";
export interface SkyShotStreak { current: number; best: number; playedToday: boolean }

const BASE = "/api/v1/sky-shot";
/** An answer the stored list does not know is read by a model before the server replies (up to ~6 s on the server; a web search runs in the background; servers before that take up to ~12 s). */
const ANSWER_TIMEOUT_MS = 15_000;
export const skyShotApi = createWordDailyApi<SkyShotState, SkyShotResult, { day: string; kicks: SkyShotKickResult[] }>(BASE, { answerTimeoutMs: ANSWER_TIMEOUT_MS, guestPracticeToday: true });
const call = createDailyGameCall(BASE);
/** A member's own streak; guests (and a failed read) have none. */
export const loadSkyShotStreak = (locale: string): Promise<SkyShotStreak | null> =>
  call<SkyShotStreak>("/streak", "GET", undefined, locale, { identity: "optional" }).catch(() => null);

export const KICKS_PER_DAY = 7;
export const KICK_SECONDS = 25;
