import type { WordDailyCalendar } from "@/features/wordgames/daily/wordDaily.logic";

/** Same calendar as the backend (sky-shot.days.ts). */
export const SKY_SHOT_CALENDAR: WordDailyCalendar = { contentStart: "2026-12-10", rankedStart: "2026-12-10", publishedDays: "open" };

/**
 * How high a kick of each rarity tier flies: `y` is the height in the 3D scene (scene units), `metres` the height the
 * counter shows there. The scene is not to scale: the sky is squeezed so that the stand, the clouds and orbit all fit
 * one camera move.
 */
export const TIER_FLIGHTS = [
  { emoji: "🥅", y: 7, metres: 12 },
  { emoji: "🏟️", y: 18, metres: 80 },
  { emoji: "☁️", y: 36, metres: 3_000 },
  { emoji: "🎈", y: 62, metres: 30_000 },
  { emoji: "🚀", y: 96, metres: 400_000 },
] as const;
export const TIERS = TIER_FLIGHTS.length;
export const MISS_EMOJI = "⬛";
/** A kick that found nobody barely leaves the grass. */
export const MISS_FLIGHT = { y: 0.6, metres: 0 } as const;

export const flightOf = (tier: number | null): { y: number; metres: number } => (tier === null ? MISS_FLIGHT : TIER_FLIGHTS[Math.max(0, Math.min(TIERS - 1, tier))]);

/** The metres the counter shows at scene height `y`: exponential between the tier heights, so the number races as the ball climbs. */
export function metresAt(y: number): number {
  if (y <= 0) return 0;
  const first = TIER_FLIGHTS[0];
  if (y <= first.y) return (y / first.y) * first.metres;
  for (let i = 1; i < TIERS; i += 1) {
    const low = TIER_FLIGHTS[i - 1];
    const high = TIER_FLIGHTS[i];
    if (y <= high.y) return low.metres * (high.metres / low.metres) ** ((y - low.y) / (high.y - low.y));
  }
  return TIER_FLIGHTS[TIERS - 1].metres;
}

/** "9 m", "850 m", "3.2 km", "400 km". */
export function formatAltitude(metres: number): string {
  if (metres < 1_000) return `${Math.round(metres)} m`;
  const km = metres / 1_000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/** One emoji per kick, in order: the shape of the run without a single answer. */
export const shareRow = (results: ReadonlyArray<{ tier: number | null }>): string =>
  results.map((r) => (r.tier === null ? MISS_EMOJI : TIER_FLIGHTS[Math.max(0, Math.min(TIERS - 1, r.tier))].emoji)).join("");

/** The share of today's other ranked players this rank beats, in whole percent; null when there is nobody to compare with. */
export function betterThan(rank: number | undefined, players: number): number | null {
  if (rank === undefined || players < 2 || rank < 1 || rank > players) return null;
  return Math.round(((players - rank) / (players - 1)) * 100);
}

/** The verdict band of a final score: 0 (grounded) to 4 (out of this world). */
export const verdictOf = (score: number): number => (score >= 400 ? 4 : score >= 300 ? 3 : score >= 200 ? 2 : score >= 100 ? 1 : 0);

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
