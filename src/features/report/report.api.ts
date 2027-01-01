import { useSyncExternalStore } from "react";
import { createDailyGameCall } from "@/lib/repositories/dailyGameApi";
import { asWordLocale } from "@/features/wordgames/copy";

/** The games that take reports, as the server names them. */
export const REPORT_GAMES = [
  "zone-match", "auction", "pistas", "minuto", "darts501", "conexiones", "dato-falso", "buscaminas", "football-race", "codenames", "draft", "sky-shot",
  "daily-challenges", "aproximado", "free-kicks", "squad-spin", "guess-the-goal", "tenable", "shared-player", "name-chain", "grid-daily", "ultimo",
  "career-path", "countdown", "football-grid", "football-treble", "party-quiz",
] as const;
export type ReportGame = (typeof REPORT_GAMES)[number];
export type ReportKind = "answer_right" | "question_wrong" | "translation_wrong" | "picture_or_name_wrong" | "other";

/** What was played: the day of a daily, the match of a room, or the run itself. The server finds the item from it. */
export interface ReportTarget { game: ReportGame; place: "daily" | "room" | "duel" | "match" | "solo"; context: string }

export interface ReportBody { round?: number; ref?: string; kind: ReportKind; typed?: string; comment?: string }

const sendReport = (target: ReportTarget, body: ReportBody, locale: string): Promise<null> =>
  createDailyGameCall("/api/v1/reports")<null>("", "POST", { ...target, ...body, locale: asWordLocale(locale) }, locale);

/** What this page has sent or is sending. The map is replaced, never changed, so that a render can hold it. */
let reports: ReadonlyMap<string, { answer: Promise<null>; done: boolean }> = new Map();
const watchers = new Set<() => void>();
const put = (key: string, entry: { answer: Promise<null>; done: boolean } | null) => {
  const next = new Map(reports);
  if (entry) next.set(key, entry); else next.delete(key);
  reports = next;
  for (const tell of watchers) tell();
};
const watch = (tell: () => void) => { watchers.add(tell); return () => { watchers.delete(tell); }; };
const noReports: typeof reports = new Map();
/** Every report of this page, by `reportKey`; it outlives the sheet and the flag. */
export const useReports = () => useSyncExternalStore(watch, () => reports, () => noReports);
export const itemKey = ({ game, place, context }: ReportTarget, item: Pick<ReportBody, "round" | "ref">) => JSON.stringify([game, place, context, item.round ?? null, item.ref ?? null]);
export const reportKey = (target: ReportTarget, body: ReportBody) => `${itemKey(target, body)} ${body.kind} ${(body.typed ?? "").toLowerCase()}`;

/** The same thing is sent once: a second ask joins the first request, and only a failed one can be sent again. */
export function reportOnce(target: ReportTarget, body: ReportBody, locale: string): Promise<null> {
  const key = reportKey(target, body);
  const before = reports.get(key);
  if (before) return before.answer;
  const answer = sendReport(target, body, locale);
  put(key, { answer, done: false });
  answer.then(() => put(key, { answer, done: true }), () => put(key, null));
  return answer;
}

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
