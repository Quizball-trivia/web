/**
 * How long one completed play of each Play-page game takes, measured on production (read-only), 2026-11-30:
 * completed plays of the 30 days 2026-10-31 → 2026-11-30 (Georgia time), plays left open over an hour dropped.
 * Each game is measured on the play its card starts: the daily / solo round where it has one, otherwise its online match.
 * - measured: the game's own start and finish times (runs, matches, rounds, served → completed daily sessions).
 * - proxy: no start time of its own, so a twin with one (Card Detective: partner plays of the same 10 cards; Stat Sniper:
 *   its Closest Wins room; Auction: first card seen → finish).
 * - estimate: not on production yet; from its timers and rules.
 */
export interface GameDuration {
  medianSec: number;
  /** Share of completed plays that finished within five minutes; null when not measured. */
  within5MinPct: number | null;
  basis: "measured" | "proxy" | "estimate";
}

export const GAME_DURATIONS: Record<string, GameDuration> = {
  "mini-squad-spin": { medianSec: 14, within5MinPct: 99.8, basis: "measured" },
  "mini-guess-the-goal": { medianSec: 18, within5MinPct: 99.9, basis: "measured" },
  "mini-final-third": { medianSec: 28, within5MinPct: 99.9, basis: "measured" },
  "daily-trueFalse": { medianSec: 29, within5MinPct: 99.5, basis: "measured" },
  "daily-careerPath": { medianSec: 59, within5MinPct: 99.0, basis: "measured" },
  // Codenames: word boards since 2026-12-26 (the 62 s measured before was the picture board); up to four clues, nine words.
  "football-codenames": { medianSec: 120, within5MinPct: null, basis: "estimate" },
  "daily-moneyDrop": { medianSec: 65, within5MinPct: 98.5, basis: "measured" },
  "daily-countdown": { medianSec: 71, within5MinPct: 99.0, basis: "measured" },
  "football-horserace": { medianSec: 74, within5MinPct: 98.4, basis: "measured" },
  tenable: { medianSec: 89, within5MinPct: 93.5, basis: "measured" },
  "dato-falso-futbolero": { medianSec: 102, within5MinPct: 98.4, basis: "measured" },
  minuto: { medianSec: 103, within5MinPct: 94.7, basis: "measured" },
  "daily-passChain": { medianSec: 104, within5MinPct: 98.2, basis: "measured" },
  "name-chain": { medianSec: 123, within5MinPct: 96.0, basis: "measured" },
  "conexiones-futboleras": { medianSec: 123, within5MinPct: 90.7, basis: "measured" },
  "mini-football-grid": { medianSec: 129, within5MinPct: 93.4, basis: "measured" },
  "football-draft": { medianSec: 135, within5MinPct: 92.5, basis: "measured" },
  "football-darts-501": { medianSec: 156, within5MinPct: 81.5, basis: "measured" },
  buscaminas: { medianSec: 157, within5MinPct: 79.8, basis: "measured" },
  // Sky Shot (new 2026-12-10): seven kicks, about two minutes; not measured yet.
  "sky-shot": { medianSec: 120, within5MinPct: null, basis: "estimate" },
  "lab-missing-xi": { medianSec: 166, within5MinPct: 89.8, basis: "measured" },
  "daily-statSniper": { medianSec: 176, within5MinPct: 100, basis: "proxy" },
  "shared-player": { medianSec: 225, within5MinPct: 90.5, basis: "measured" },
  // Kick Off since Season 3: 145 full matches of its first evening, 2026-12-21 (the ranked quiz before it: 231 s).
  match: { medianSec: 391, within5MinPct: 9.7, basis: "measured" },
  "daily-cardDetective": { medianSec: 354, within5MinPct: 40.8, basis: "proxy" },
  pistas: { medianSec: 431, within5MinPct: 22.5, basis: "measured" },
  "football-treble": { medianSec: 480, within5MinPct: null, basis: "estimate" },
  "football-chess": { medianSec: 600, within5MinPct: null, basis: "estimate" },
  // Auction since 2026-12-24 (four managers, 11 players and a manager each, then a league): NOT measured yet. The 618 s
  // here before was a proxy taken on the old three-manager auction. From its timers, with every seat bidding at the
  // computer managers' pace (300 simulated tables): table reveal 6 s + formation about 8 s + bidding about 700 s
  // (about 53 lots: 11.4 s of bidding and a 2 s result each) + tactics about 25 s, then the league: about 85 s when it is
  // fast forwarded and the final watched (the number used here), 428 s watched in full, a few seconds when the
  // manager leaves for his result. So about 12.5 to 19.5 minutes; replace with the measured median once there is one.
  auction: { medianSec: 830, within5MinPct: null, basis: "estimate" },
};

/**
 * "Under 5 min" means a play reliably ends within five minutes: at least this share of plays does. Every measured
 * game sits either at 89.8 % or more or at 81.5 % or less, so the line falls in that gap rather than next to a game.
 */
export const QUICK_MIN_WITHIN_5_MIN_PCT = 85;

export function isQuickByDuration(slug: string): boolean {
  const pct = GAME_DURATIONS[slug]?.within5MinPct;
  return pct != null && pct >= QUICK_MIN_WITHIN_5_MIN_PCT;
}
