import type { WordDailyCalendar } from "@/features/wordgames/daily/wordDaily.logic";
import type { Locale } from "@/lib/i18n/locale-config";
import { formatUnit } from "@/lib/i18n/units";

/** Same calendar as the backend (sky-shot.days.ts). */
export const SKY_SHOT_CALENDAR: WordDailyCalendar = { contentStart: "2026-12-13", rankedStart: "2026-12-21", publishedDays: "open" };

/** One mark per rarity tier, most obvious first: the pips, the summary and the share row. */
export const TIER_EMOJI = ["🥅", "🏟️", "☁️", "🎈", "🚀"] as const;
export const TIERS = TIER_EMOJI.length;
export const MISS_EMOJI = "⬛";
const tierIndex = (tier: number) => Math.max(0, Math.min(TIERS - 1, tier));

/**
 * The climb is one journey: every kick starts where the last one left the ball, so the ball's height is the run's
 * score. `y` is the height in the 3D scene (scene units), `metres` what the counter shows there. The scene is not to
 * scale: the sky is squeezed so that the stand, the clouds and orbit all fit one climb.
 */
export const MAX_SCORE = 700;
/** Scene units climbed per 100 points (one kick with the rarest answer). */
export const MARK_STEP_Y = 19.2;
export const TOP_Y = MARK_STEP_Y * (MAX_SCORE / 100);
/** A mark every 100 points: what is up there, and how high it is. The last one is the Moon. */
export const ALTITUDE_MARKS = [
  { emoji: "🏟️", y: MARK_STEP_Y, metres: 100 },
  { emoji: "☁️", y: MARK_STEP_Y * 2, metres: 3_000 },
  { emoji: "🎈", y: MARK_STEP_Y * 3, metres: 30_000 },
  { emoji: "🌌", y: MARK_STEP_Y * 4, metres: 100_000 },
  { emoji: "🛰️", y: MARK_STEP_Y * 5, metres: 400_000 },
  { emoji: "☄️", y: MARK_STEP_Y * 6, metres: 36_000_000 },
  { emoji: "🌕", y: TOP_Y, metres: 384_400_000 },
] as const;
/** A kick that found nobody: the ball hops this high and comes back. */
export const MISS_HOP_Y = 0.6;

/** The scene height a run with this score has climbed to. */
export const heightOfScore = (score: number): number => (Math.max(0, Math.min(MAX_SCORE, score)) / MAX_SCORE) * TOP_Y;

/**
 * What the avatar picks up on the way, one step at every mark: a pilot's goggles and scarf, a hot-air balloon overhead,
 * wings in its place, a space helmet (the air is gone: goggles and scarf come off), a flying saucer to stand on, rocket
 * boosters under the saucer, a rocket to ride in its place, and at the very top a landing on the Moon in a space suit, the
 * country's flag planted beside you. The
 * jetpack itself comes with leaving the grass.
 */
export const GEAR_LEVELS = [
  { id: "goggles", score: 50 },
  { id: "balloon", score: 100 },
  { id: "wings", score: 200 },
  { id: "helmet", score: 300 },
  { id: "saucer", score: 400 },
  { id: "boosters", score: 500 },
  { id: "rocket", score: 600 },
  { id: "moon", score: MAX_SCORE },
] as const;
export type GearId = (typeof GEAR_LEVELS)[number]["id"];
/** How many of the gear levels a player at scene height `y` has reached: 0 on the way to the first, 8 at the very top. */
export const gearLevelAt = (y: number): number => GEAR_LEVELS.filter((level) => y >= heightOfScore(level.score) - 0.02).length;

/** The metres the counter shows at scene height `y`: exponential between the marks, so the number races as the ball climbs. */
export function metresAt(y: number): number {
  if (y <= 0) return 0;
  const first = ALTITUDE_MARKS[0];
  if (y <= first.y) return (y / first.y) * first.metres;
  for (let i = 1; i < ALTITUDE_MARKS.length; i += 1) {
    const low = ALTITUDE_MARKS[i - 1];
    const high = ALTITUDE_MARKS[i];
    if (y <= high.y) return low.metres * (high.metres / low.metres) ** ((y - low.y) / (high.y - low.y));
  }
  return ALTITUDE_MARKS[ALTITUDE_MARKS.length - 1].metres;
}

/** "9 m", "850 m", "3.2 km", "400 km", "36,000 km"; with a locale, its own units and separators. */
export function formatAltitude(metres: number, locale?: Locale): string {
  if (locale && locale !== "en") {
    if (metres < 1_000) return formatUnit(Math.round(metres), "meter", locale);
    const km = metres / 1_000;
    return formatUnit(km < 10 ? Math.round(km * 10) / 10 : Math.round(km), "kilometer", locale, 1);
  }
  if (metres < 1_000) return `${Math.round(metres)} m`;
  const km = metres / 1_000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString("en-US")} km`;
}

/** A score as a ranking table writes it: the height that run reached. */
export const heightText = (score: number, locale?: Locale): string => formatAltitude(metresAt(heightOfScore(score)), locale);

/** The climb that beats the run ahead (one point above it, as the other boards count); null when there is none. */
export const heightGapText = (mine: number, ahead: number, locale?: Locale): string | null => {
  // (The top cannot be beaten: there is no climb to name.)
  if (ahead >= MAX_SCORE) return null;
  const metres = metresAt(heightOfScore(ahead + 1)) - metresAt(heightOfScore(mine));
  return metres > 0 ? formatAltitude(metres, locale) : null;
};

/** One emoji per kick, in order: the shape of the run without a single answer. */
export const shareRow = (results: ReadonlyArray<{ tier: number | null }>): string =>
  results.map((r) => (r.tier === null ? MISS_EMOJI : TIER_EMOJI[tierIndex(r.tier)])).join("");

/** The share of today's other ranked players this rank beats, in whole percent; null when there is nobody to compare with. */
export function betterThan(rank: number | undefined, players: number): number | null {
  if (rank === undefined || players < 2 || rank < 1 || rank > players) return null;
  return Math.round(((players - rank) / (players - 1)) * 100);
}

/** The verdict band of a final score: 0 (grounded) to 4 (out of this world). */
export const verdictOf = (score: number): number => (score >= 500 ? 4 : score >= 400 ? 3 : score >= 200 ? 2 : score >= 100 ? 1 : 0);

