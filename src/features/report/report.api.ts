import { createDailyGameCall } from "@/lib/repositories/dailyGameApi";
import { asWordLocale } from "@/features/wordgames/copy";

/** The games that take reports, as the server names them. */
export const REPORT_GAMES = [
  "zone-match", "auction", "pistas", "minuto", "darts501", "conexiones", "dato-falso", "buscaminas", "football-race", "codenames", "draft", "sky-shot",
  "daily-challenges", "aproximado", "free-kicks", "squad-spin", "guess-the-goal", "tenable", "shared-player", "name-chain", "grid-daily", "ultimo",
  "career-path", "countdown",
] as const;
export type ReportGame = (typeof REPORT_GAMES)[number];
export type ReportKind = "answer_right" | "question_wrong" | "translation_wrong" | "picture_or_name_wrong" | "other";

/** What was played: the day of a daily, the match of a room, or the run itself. The server finds the item from it. */
export interface ReportTarget { game: ReportGame; place: "daily" | "room" | "duel" | "match" | "solo"; context: string }

export interface ReportBody { round?: number; ref?: string; kind: ReportKind; typed?: string; comment?: string }

export const sendReport = (target: ReportTarget, body: ReportBody, locale: string): Promise<null> =>
  createDailyGameCall("/api/v1/reports")<null>("", "POST", { ...target, ...body, locale: asWordLocale(locale) }, locale);

/** The report name of a room or duel game ("shared_player"); null for a game that takes none here. */
export function reportGameOf(game: string): ReportGame | null {
  const name = game.replaceAll("_", "-");
  return REPORT_GAMES.find((g) => g === name) ?? null;
}

const length = (value: unknown) => (Array.isArray(value) ? value.length : 0);
/** How many rounds of a finished room match were on screen, from whichever field its game keeps them in; 0 when it has none. */
export function roundsPlayed(view: unknown): number {
  const v = (view ?? {}) as Record<string, unknown>;
  const kept = length(v.review) || length(v.results) || length(v.legLog);
  if (kept) return kept;
  if (typeof v.totalBoards === "number" && typeof v.board === "number") return Math.min(v.board + 1, v.totalBoards);
  if (typeof v.lists === "number" && typeof v.list === "number") return Math.min(v.list + 1, v.lists);
  return 0;
}
