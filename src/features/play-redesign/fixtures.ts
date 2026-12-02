import { ALL_DEMO_MODES, demoText } from "@/features/demos/demoModes";
import type { LeaderboardEntry } from "@/lib/domain/leaderboard";
import { BOARDS, ME } from "@/features/leaderboard/preview/fixtures";
import type { TierName } from "@/utils/tierVisuals";

/** Sample data for the Play redesign prototype: real game names and art, invented ranks, ratings and players. */

/** Prototype-only game kinds (the real page has its own in features/play/season3/gameKinds.ts). */
export type GameKind = "h2h" | "player" | "lists" | "numbers" | "quiz" | "arcade";

export const KIND_LABEL: Record<GameKind, string> = {
  h2h: "Head-to-head",
  player: "Guess the player",
  lists: "Lists & grids",
  numbers: "Numbers & stats",
  quiz: "Quick quiz",
  arcade: "Arcade",
};

export interface ProtoGame {
  slug: string;
  title: string;
  description: string;
  kind: GameKind;
  tier: TierName | null;
  rp: number;
  nextRp: number;
  rank: number;
  dailyDone: boolean;
  /** Order in the player's own games (most played first). */
  mine?: number;
  isNew?: boolean;
  online: number;
}

type Seed = Omit<ProtoGame, "title" | "description"> & { title?: string; description?: string };

const SEEDS: Seed[] = [
  { slug: "match", title: "Quiz Match", description: "The classic 1v1 football quiz.", kind: "h2h", tier: "Starting11", rp: 1840, nextRp: 2050, rank: 412, dailyDone: true, mine: 1, online: 1284 },
  { slug: "football-draft", kind: "h2h", tier: "Key Player", rp: 2105, nextRp: 2300, rank: 88, dailyDone: false, mine: 2, isNew: true, online: 3210 },
  { slug: "football-darts-501", kind: "numbers", tier: "Rotation", rp: 1520, nextRp: 1650, rank: 1903, dailyDone: true, mine: 3, isNew: true, online: 940 },
  { slug: "mini-football-grid", kind: "h2h", tier: "Bench", rp: 1310, nextRp: 1450, rank: 2650, dailyDone: false, mine: 4, online: 1720 },
  { slug: "conexiones-futboleras", kind: "lists", tier: "Youth Prospect", rp: 1110, nextRp: 1250, rank: 8120, dailyDone: false, mine: 5, isNew: true, online: 610 },
  { slug: "auction", kind: "h2h", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 820 },
  { slug: "football-codenames", kind: "h2h", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 450 },
  { slug: "tenable", kind: "lists", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 530 },
  { slug: "minuto", kind: "numbers", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: true, online: 380 },
  { slug: "shared-player", kind: "player", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 470 },
  { slug: "name-chain", kind: "lists", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 300 },
  { slug: "football-horserace", kind: "quiz", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 260 },
  { slug: "dato-falso-futbolero", kind: "quiz", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: true, online: 290 },
  { slug: "buscaminas", kind: "lists", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 340 },
  { slug: "pistas", kind: "player", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: true, online: 690 },
  { slug: "daily-careerPath", kind: "player", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 510 },
  { slug: "daily-cardDetective", kind: "player", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 220 },
  { slug: "lab-missing-xi", kind: "player", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 410 },
  { slug: "daily-passChain", title: "Pass Chain", kind: "player", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 180 },
  { slug: "mini-guess-the-goal", kind: "player", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: true, online: 240 },
  { slug: "daily-statSniper", title: "Closest Wins", kind: "numbers", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 200 },
  { slug: "daily-moneyDrop", kind: "numbers", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 150 },
  { slug: "daily-countdown", kind: "quiz", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 170 },
  { slug: "daily-trueFalse", kind: "quiz", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 130 },
  { slug: "mini-final-third", kind: "arcade", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 210 },
  { slug: "mini-squad-spin", kind: "arcade", tier: null, rp: 0, nextRp: 0, rank: 0, dailyDone: false, online: 190 },
];

const MODES = new Map(ALL_DEMO_MODES.map((mode) => [mode.slug, mode]));

export const GAMES: ProtoGame[] = SEEDS.map((seed) => {
  const mode = MODES.get(seed.slug);
  return {
    ...seed,
    title: seed.title ?? (mode ? demoText(mode.title, "en") : seed.slug),
    description: seed.description ?? (mode ? demoText(mode.description, "en") : ""),
  };
});

export const GAME_BY_SLUG = new Map(GAMES.map((game) => [game.slug, game]));
export const MY_GAMES = GAMES.filter((game) => game.mine).sort((a, b) => (a.mine ?? 0) - (b.mine ?? 0));
export const DAILIES_DONE = GAMES.filter((game) => game.dailyDone).length;
export const STREAK = { current: 23, best: 41, lastDays: [1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1] };
export const COINS = 1240;
export const DAILY_COINS = 20;

/** A per-game table: the shared leaderboard fixture, with names and points shifted so each game looks different. */
export function boardFor(game: ProtoGame): LeaderboardEntry[] {
  const base = BOARDS.global;
  const shift = GAMES.indexOf(game) + 1;
  return base.map((row, index) => {
    const source = base[(index + shift * 3) % base.length];
    return {
      ...row,
      username: source.username,
      country: source.country,
      rankPoints: Math.max(900, row.rankPoints - shift * 23),
      tier: source.tier,
      avatar: source.avatar,
    };
  });
}

export function myEntryFor(game: ProtoGame): LeaderboardEntry | null {
  if (!game.tier) return null;
  return {
    id: ME.id, rank: game.rank, username: ME.username, avatar: "avatar-2", avatarCustomization: null,
    country: ME.country, tier: game.tier, rankPoints: game.rp, isCurrentUser: true, trend: "up", trendValue: 12,
  };
}
