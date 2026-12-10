import { createWordDailyApi, type WordRunStateBase } from "@/features/wordgames/daily/wordDaily.api";
import type { WordDailyGame } from "@/features/wordgames/daily/wordDaily.games";
import { createDailyGameCall } from "@/lib/repositories/dailyGameApi";
import { skyShotCopy, type PromptFamily } from "./skyShot.copy";
import { SKY_SHOT_CALENDAR } from "./skyShot.logic";

/** What the fact set is called, per language; English is always there. */
export type PromptLabel = { en: string } & Partial<Record<"ka" | "es" | "tr" | "ru" | "pt" | "de" | "fr" | "el", string>>;
export interface SkyShotPrompt { family: PromptFamily; label: PromptLabel }
/** A settled kick (backend sky-shot.rules PublicKick): the names are only ever of a prompt this run has finished with. */
export interface SkyShotKickResult {
  prompt: SkyShotPrompt | null; found: string | null; tier: number | null; points: number; total: number | null;
  obvious: string | null; rarest: string[] | null;
}
/** Server-held run state (backend sky-shot.rules PublicRunState): never an accepted name of an open prompt. */
export interface SkyShotState extends WordRunStateBase {
  kick: number; totalKicks: number; kickMs: number; tierPoints: number[]; maxScore: number;
  prompt: SkyShotPrompt | null; lockedUntil: string | null; attempt: number;
  last: { n: number; kind: "ok" | "wrong" | "used"; text: string } | null;
  settled: (SkyShotKickResult & { reason: "found" | "time" }) | null;
  results: SkyShotKickResult[];
}
export type SkyShotResult = "ok" | "wrong" | "used" | "locked" | "late";
export interface SkyShotStreak { current: number; best: number; playedToday: boolean }

const BASE = "/api/v1/sky-shot";
export const skyShotApi = createWordDailyApi<SkyShotState, SkyShotResult, { day: string; kicks: SkyShotKickResult[] }>(BASE);
const call = createDailyGameCall(BASE);
/** A member's own streak; guests (and a failed read) have none. */
export const loadSkyShotStreak = (locale: string): Promise<SkyShotStreak | null> =>
  call<SkyShotStreak>("/streak", "GET", undefined, locale, { identity: "optional" }).catch(() => null);

export const KICKS_PER_DAY = 5;
export const KICK_SECONDS = 25;

export const skyShotGame = (locale: string): WordDailyGame => {
  const c = skyShotCopy(locale);
  return {
    modeId: "skyShot", route: "/sky-shot", roomGame: null, brand: c.brand, hero: "/assets/demos/game-modes/sky-shot.webp",
    calendar: SKY_SHOT_CALENDAR, tag: c.tag, lines: c.lines(KICKS_PER_DAY, KICK_SECONDS),
  };
};
