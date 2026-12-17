import type { Locale } from "@/lib/i18n/locale";
import type { Scores, Seat } from "@/features/duel/duel.views";
import { formatMinute, type MinuteValue, type MinutoGoalCard } from "@/features/minuto/minuto.logic";
import { nameFor } from "@/features/minuto/minuto.copy";
import { reviewCopy } from "./review.copy";

/** What the servers send with a finished match (absent from one that does not keep it): its closed rounds, in order. */
export type MinutoReview = Array<{ goal: MinutoGoalCard; guesses: [number | null, number | null]; answer: MinuteValue; points: Scores }>;
export type PistasReview = Array<{ answer: string; winner: Seat | null; clue: number; points: number; wrong: [string | null, string | null]; clues: string[] }>;
export type BuscaminasReview = Array<{ prompt: string; outcome: "mine" | "cleared"; by: Seat | null; points: Scores; impostors: string[]; picks: Array<{ name: string; seat: Seat; auto: boolean; fits: boolean }> }>;
export type CountdownReview = Array<{ prompt: string; claims: Array<{ seat: number; name: string }>; missed: string[] }>;
export type CareerReview = Array<{ name: string; clubs: string[]; winner: number | null; guesses: string[][]; passed: boolean[] }>;
export type NameChainReview = Array<{
  chain: Array<{ name: string; by: number | null }>; letter: string; winner: number | null; ended: { seat: number; reason: "time" | "pass" | "left" } | null; could: string[];
}>;

/** One round on the result screen, whatever the game: what was asked, the answer, and what each player gave. */
export interface ReviewRow {
  title: string;
  won: "me" | "rival" | "both" | "none";
  answer: string | null;
  me: string;
  rival: string;
  /** Longer lists, folded away. */
  lists: Array<{ label: string; names: string[] }>;
}
interface Who { me: number; locale: string }

const other = (seat: number) => (seat === 0 ? 1 : 0);
const wonBy = (winner: number | null, me: number): ReviewRow["won"] => (winner === null ? "none" : winner === me ? "me" : "rival");
const byPoints = (points: readonly number[], me: number): ReviewRow["won"] => {
  const [mine, theirs] = [points[me], points[other(me)]];
  return mine === theirs ? (mine > 0 ? "both" : "none") : mine > theirs ? "me" : "rival";
};
const lists = (...all: Array<{ label: string; names: string[] }>) => all.filter((l) => l.names.length > 0);
const plus = (points: number) => (points > 0 ? ` · +${points}` : "");

export function minutoReview(review: MinutoReview, { me, locale }: Who): ReviewRow[] {
  const c = reviewCopy(locale);
  const name = (n: MinutoGoalCard["scorer"]["name"]) => nameFor(n, locale as Locale);
  return review.map((r) => {
    const gave = (seat: number) => (r.guesses[seat] === null ? c.noAnswer : `${r.guesses[seat]}'${plus(r.points[seat])}`);
    return {
      title: `${name(r.goal.scorer.name)} · ${name(r.goal.home.name)} – ${name(r.goal.away.name)} (${r.goal.year})`,
      won: byPoints(r.points, me), answer: formatMinute(r.answer), me: gave(me), rival: gave(other(me)), lists: [],
    };
  });
}

export function pistasReview(review: PistasReview, { me, locale }: Who): ReviewRow[] {
  const c = reviewCopy(locale);
  return review.map((r) => {
    const gave = (seat: number) => (r.winner === seat ? `✓${plus(r.points)}` : r.wrong[seat] ? `✗ ${r.wrong[seat]}` : c.noAnswer);
    return { title: r.answer, won: wonBy(r.winner, me), answer: null, me: gave(me), rival: gave(other(me)), lists: lists({ label: c.clues, names: r.clues }) };
  });
}

export function buscaminasReview(review: BuscaminasReview, { me, locale, random }: Who & { random: string }): ReviewRow[] {
  const c = reviewCopy(locale);
  return review.map((r) => {
    const gave = (seat: number) => r.picks.filter((p) => p.seat === seat).map((p) => `${p.fits ? "" : "✗ "}${p.name}${p.auto ? ` (${random})` : ""}`).join(", ") || "—";
    return { title: r.prompt, won: byPoints(r.points, me), answer: `${c.impostors}: ${r.impostors.join(", ")}`, me: gave(me), rival: gave(other(me)), lists: [] };
  });
}

export function countdownReview(review: CountdownReview, { me, locale }: Who): ReviewRow[] {
  const c = reviewCopy(locale);
  return review.map((r) => {
    const named = (seat: number) => r.claims.filter((x) => x.seat === seat).map((x) => x.name);
    const gave = (seat: number) => (named(seat).length ? `${named(seat).length} · ${named(seat).join(", ")}` : c.noAnswer);
    return { title: r.prompt, won: byPoints([0, 1].map((seat) => named(seat).length), me), answer: null, me: gave(me), rival: gave(other(me)), lists: lists({ label: c.nobodyNamed, names: r.missed }) };
  });
}

export function careerReview(review: CareerReview, { me, locale }: Who): ReviewRow[] {
  const c = reviewCopy(locale);
  return review.map((r) => {
    const gave = (seat: number) => {
      const said = r.guesses[seat] ?? [];
      const wrong = (r.winner === seat ? said.slice(0, -1) : said).map((text) => `✗ ${text}`);
      return [...wrong, ...(r.winner === seat ? ["✓"] : r.passed[seat] ? [c.passed] : [])].join(", ") || c.noAnswer;
    };
    return { title: r.name, won: wonBy(r.winner, me), answer: r.clubs.join(" → "), me: gave(me), rival: gave(other(me)), lists: [] };
  });
}

export function nameChainReview(review: NameChainReview, { me, locale }: Who): ReviewRow[] {
  const c = reviewCopy(locale);
  const how = { time: c.ranOut, pass: c.gaveUp, left: c.left };
  return review.map((r, i) => {
    const gave = (seat: number) => {
      const said = r.chain.filter((link) => link.by === seat).map((link) => link.name);
      return [...said, ...(r.ended?.seat === seat ? [`✗ ${how[r.ended.reason]}${r.letter ? ` (${r.letter.toUpperCase()})` : ""}`] : [])].join(", ") || "—";
    };
    return { title: `${i + 1}. ${r.chain.map((link) => link.name).join(" → ")}`, won: wonBy(r.winner, me), answer: null, me: gave(me), rival: gave(other(me)), lists: lists({ label: `${c.couldSay} (${r.letter.toUpperCase()})`, names: r.could }) };
  });
}
