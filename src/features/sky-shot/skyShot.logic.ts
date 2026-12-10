import type { WordDailyCalendar } from "@/features/wordgames/daily/wordDaily.logic";

/** Same calendar as the backend (sky-shot.days.ts). */
export const SKY_SHOT_CALENDAR: WordDailyCalendar = { contentStart: "2026-12-07", rankedStart: "2026-12-09", publishedDays: "open" };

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
 * boosters under the saucer, a rocket to ride in its place, and at the very top, by the Moon, a spaceship of its own. The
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
  { id: "ship", score: MAX_SCORE },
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

/** "9 m", "850 m", "3.2 km", "400 km", "36,000 km". */
export function formatAltitude(metres: number): string {
  if (metres < 1_000) return `${Math.round(metres)} m`;
  const km = metres / 1_000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString("en-US")} km`;
}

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

/** Balls earned by keeping a streak alive (the current streak decides: miss a day and it is back to the match ball). */
export const BALL_SKINS = [
  { id: "match", streak: 0, tint: "#ffffff", glow: "#ffffff" },
  { id: "flame", streak: 3, tint: "#ffb36b", glow: "#ff6a1a" },
  { id: "gold", streak: 7, tint: "#ffd95a", glow: "#ffc400" },
  { id: "ice", streak: 14, tint: "#a8e6ff", glow: "#4fc3ff" },
  { id: "galaxy", streak: 30, tint: "#c9a6ff", glow: "#8a4dff" },
] as const;
export type BallSkin = (typeof BALL_SKINS)[number];
export type BallSkinId = BallSkin["id"];

export const ballSkinFor = (streak: number): BallSkin => [...BALL_SKINS].reverse().find((skin) => streak >= skin.streak) ?? BALL_SKINS[0];
/** The next ball to earn and the days still to go; null once every ball is earned. */
export function nextBallSkin(streak: number): { skin: BallSkin; days: number } | null {
  const next = BALL_SKINS.find((skin) => skin.streak > streak);
  return next ? { skin: next, days: next.streak - streak } : null;
}
