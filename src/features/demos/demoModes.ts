import type { DailyChallengeType } from "@/lib/domain/dailyChallenge";
import { FIFA_MODES } from "@/features/fifa-universe/registry";
import type { GameTexts } from "./texts/types";

export interface DemoModeCard {
  slug: string;
  /** English; the other languages are in texts/, read with `modeText`. */
  title: string;
  description: string;
  group: "featured" | "daily";
  dailyType?: DailyChallengeType;
}

// The 1v1 training match demo is hidden from the hub for now — it will be
// continued as a separate feature. The /demos/match route (DemoTraining)
// stays wired so it can still be reached directly.
const HIDDEN_DEMO_MODES: DemoModeCard[] = [
  // Retired 2026-10-26 per owner: Conexiones futboleras is the real game; /demos/lab-connections-race still opens.
  {
    slug: "lab-connections-race",
    title: "Connections Race",
    description: "16 players hide four secret groups — find them before your rival.",
    group: "featured",
  },
  // Retired 2026-10-28: Football Darts 501 is the real game; /demos/lab-stat-501 still opens.
  {
    slug: "lab-stat-501",
    title: "Stat 501",
    description: "Darts with footballers — count down from 501 using real career stats.",
    group: "featured",
  },
  // The live Guess the Goal runs on its own public page (guest session) and /guess-the-goal, not through the demo hub.
  {
    slug: "guess-the-goal",
    title: "Guess the Goal",
    description: "A legendary goal replays on the tactics board. Name it, then watch the clip.",
    group: "daily",
  },
  // Buscaminas futbolero runs on its own public page and /buscaminas, not through the demo hub.
  {
    slug: "buscaminas",
    title: "Football Minesweeper",
    description: "16 players, 12 fit the clue, 4 are mines. 5 quick rounds a day, plus an optional extended challenge.",
    group: "daily",
  },
  {
    slug: "pistas",
    title: "Football Clues",
    description: "10 players a day, 10 clues each. Guess early for more points.",
    group: "daily",
  },
  {
    slug: "minuto",
    title: "What Minute?",
    description: "10 famous goals a day: guess the minute each one went in.",
    group: "daily",
  },
  {
    slug: "sky-shot",
    title: "Longshot",
    description: "7 kicks a day: type an answer that fits the prompt. The rarer your answer, the higher the ball flies, all the way to the Moon.",
    group: "daily",
  },
  {
    slug: "shared-player",
    title: "Played for Both",
    description: "Two clubs, 20 seconds: name a footballer who played for both. 10 pairs a day.",
    group: "daily",
  },
  {
    slug: "tenable",
    title: "Football Tenable",
    description: "One hidden top 10 a day. Name who is on it before the tower beats you.",
    group: "daily",
  },
  {
    slug: "name-chain",
    title: "Football Name Chain",
    description: "Name a footballer starting with the last letter of the previous one. 3 chains a day.",
    group: "daily",
  },
  {
    slug: "football-horserace",
    title: "Football Horserace",
    description: "Your nation against three: pick the stats it leads and race to the line. One race a day.",
    group: "daily",
  },
  {
    slug: "football-codenames",
    title: "Football Codenames",
    description: "25 football words with a second meaning, one clue from the Scout. Find your 9 and dodge the Own Goal. A new board every day, and practice any time.",
    group: "daily",
  },
  {
    slug: "conexiones-futboleras",
    title: "Football Connections",
    description: "16 footballers, 4 hidden links. Find the groups of four: one board a day, or a 1v1 with a friend.",
    group: "daily",
  },
  {
    slug: "football-darts-501",
    title: "Football Darts 501",
    description: "Darts with footballers: start on 501, name a player and his number comes off. Check out between 0 and −10. One leg a day, or rooms of 2–6 with friends.",
    group: "daily",
  },
  {
    slug: "football-draft",
    title: "Football Draft",
    description: "Spin a real club and season, sign one player, repeat until your XI is full, then play the league season. A new draft every day, or with friends.",
    group: "daily",
  },
  {
    slug: "dato-falso-futbolero",
    title: "Football Odd One Out",
    description: "One footballer, five facts, one of them fake. Spot it: 10 cards a day, two jokers.",
    group: "daily",
  },
  {
    slug: "ultimo",
    title: "Last Answer Standing",
    description: "5 football lists a day. Name answers before the shrinking clock runs out.",
    group: "daily",
  },
  {
    slug: "match",
    title: "1v1 Match",
    description: "The flagship head-to-head quiz duel — bans, halves and a live scoreboard.",
    group: "featured",
  },
];

export const FEATURED_DEMO_MODES: DemoModeCard[] = [
  {
    slug: "weekend-league",
    title: "Weekend League",
    description: "Live multiplayer tournament — 1,000 players answer the same quiz at the same time.",
    group: "featured",
  },
  {
    slug: "auction",
    title: "Auction",
    description: "Football Auction gives you €300M to sign 11 players. Outbid three rivals, set your tactics and finish in the top two to reach the final.",
    group: "featured",
  },
];

// Prototype mini-games (features/mini-games) — self-contained, no backend.
// In-game copy is English-only for now (prototypes); hub cards are bilingual.
const ALL_MINI_GAME_DEMO_MODES: DemoModeCard[] = [
  {
    slug: "mini-final-third",
    title: "Free Kicks",
    description: "Know football, read the goal, take the shot — cash out or ride the multiplier.",
    group: "featured",
  },
  {
    slug: "mini-road-to-goal",
    title: "Road to Goal",
    description: "Beat 11 defenders with 11 football questions — bank each zone or risk the tackle.",
    group: "featured",
  },
  {
    slug: "mini-squad-spin",
    title: "Squad Spin",
    description: "Spin the reels — club, position, nation — then name a player who fits.",
    group: "featured",
  },
  {
    slug: "mini-trivia-spin",
    title: "Trivia Spin",
    description: "Answer to earn spins, then let the wheel decide your payout.",
    group: "featured",
  },
  {
    slug: "mini-penalty-shootout",
    title: "Penalty Shootout",
    description: "Answer to earn a shot, pick your corner against the keeper — five rounds.",
    group: "featured",
  },
  {
    slug: "mini-daily-jackpot",
    title: "Daily Jackpot",
    description: "One hard question a day — a pot that climbs until someone cracks it.",
    group: "featured",
  },
  {
    slug: "mini-pass-chain",
    title: "Pass Chain",
    description: "Link two players through shared clubs — fewer links score higher.",
    group: "featured",
  },
  {
    slug: "mini-accumulator",
    title: "Accumulator",
    description: "Pick 5 legs, one stake, all must land — odds multiply, cash out late.",
    group: "featured",
  },
  {
    slug: "mini-squad-collection",
    title: "Squad Collection",
    description: "Answer to pull player cards and fill your formation — pack-opening reveals.",
    group: "featured",
  },
  {
    slug: "mini-bet-slip-booster",
    title: "Bet Slip Booster",
    description: "A 3-leg slip — answer club questions to boost each leg's odds.",
    group: "featured",
  },
  {
    slug: "mini-half-time-trivia",
    title: "Half-Time Trivia",
    description: "A live match at half-time — a 60-second quiz above the markets.",
    group: "featured",
  },
  {
    slug: "mini-odds-board",
    title: "Odds Board",
    description: "Every answer is priced like a market — obvious pays 1.2x, contrarian 6x.",
    group: "featured",
  },
  {
    slug: "mini-football-grid",
    title: "Football Tic Tac Toe",
    description: "Tic-tac-toe on a club × nation grid — claim cells by naming players.",
    group: "featured",
  },
  {
    slug: "mini-survivor",
    title: "Survivor",
    description: "Sudden death — questions get harder until one mistake ends the run.",
    group: "featured",
  },
  {
    slug: "mini-trivia-mines",
    title: "Trivia Mines",
    description: "Dribble past hidden defenders — scout them out with your knowledge.",
    group: "featured",
  },
  {
    slug: "mini-quiz-board",
    title: "Quiz Board",
    description: "Jeopardy-style value board vs the AI — steal tiles when it slips.",
    group: "featured",
  },
  {
    slug: "mini-last-one-standing",
    title: "Last One Standing",
    description: "100 players, nine cuts, one survivor — answer fast to stay alive.",
    group: "featured",
  },
  {
    slug: "mini-golden-goal",
    title: "Golden Goal",
    description: "Blitz duel — speed and accuracy push the ball; first goal wins.",
    group: "featured",
  },
  {
    slug: "mini-career-race",
    title: "Career Race",
    description: "Transfer trail reveals club by club — buzz before your rival.",
    group: "featured",
  },
  {
    slug: "mini-guess-the-goal",
    title: "Guess the Goal",
    description: "An iconic goal replays on the tactics board — name it early for more points.",
    group: "featured",
  },
  {
    slug: "mini-stat-sniper",
    title: "Closest Wins",
    description: "No options — slide to your best guess and score on proximity.",
    group: "featured",
  },
];

// Hidden from the hub per owner (2026-08-18); routes stay reachable directly.
const HIDDEN_MINI_SLUGS = [
  "mini-trivia-spin",
  "mini-penalty-shootout",
  "mini-daily-jackpot",
  "mini-golden-goal",
  "mini-survivor",
];

export const MINI_GAME_DEMO_MODES: DemoModeCard[] = ALL_MINI_GAME_DEMO_MODES.filter(
  (mode) => !HIDDEN_MINI_SLUGS.includes(mode.slug),
);
const HIDDEN_MINI_MODES: DemoModeCard[] = ALL_MINI_GAME_DEMO_MODES.filter((mode) =>
  HIDDEN_MINI_SLUGS.includes(mode.slug),
);
// Concept prototypes (features/game-mode-lab) — client-only playground used to
// test new game-mode ideas with users before committing to build them.
// In-game copy is English-only for now (prototypes); hub cards are bilingual.
export const LAB_DEMO_MODES: DemoModeCard[] = [
  {
    slug: "lab-own-goal",
    title: "Own Goal",
    description: "Football Codenames — claim your team's meme cards and dodge the Own Goal.",
    group: "featured",
  },
  {
    slug: "lab-say-it-with-memes",
    title: "Say It With Memes",
    description: "Explain footballers using only meme cards — no words allowed.",
    group: "featured",
  },
  {
    slug: "lab-draft-battle",
    title: "Draft Battle",
    description: "Spin for legendary squads, draft an XI, prove you know them, chase the cup.",
    group: "featured",
  },
  {
    slug: "lab-top-10-knockout",
    title: "Top 10 Knockout",
    description: "Take turns naming players from a hidden Top 10 list — three lives each.",
    group: "featured",
  },
  {
    slug: "lab-missing-xi",
    dailyType: "missingXi",
    title: "Missing XI",
    description: "Rebuild a legendary starting XI shirt by shirt against a rival.",
    group: "featured",
  },
  {
    slug: "lab-ball-knowledge",
    title: "Ball Knowledge",
    description: "Rare answers score big, obvious ones score small — who really knows football?",
    group: "featured",
  },
  {
    slug: "lab-bingo-battle",
    title: "Bingo Battle",
    description: "Place each player on a category square — first to complete a line wins.",
    group: "featured",
  },
];

const DAILY_DEMO_COPY: Record<DailyChallengeType, { title: string; description: string }> = {
  moneyDrop: {
    title: "Money Drop",
    description: "Protect your prize money — every wrong answer costs you.",
  },
  trueFalse: {
    title: "True or False",
    description: "Quick-fire football statements — call them true or false.",
  },
  clues: {
    title: "Who Am I?",
    description: "Clues reveal one by one — guess the player before they run out.",
  },
  countdown: {
    title: "Countdown",
    description: "Name as many correct answers as you can before the clock hits zero.",
  },
  putInOrder: {
    title: "Put In Order",
    description: "Drag and drop to rank players and clubs in the right order.",
  },
  imposter: {
    title: "Imposter",
    description: "Spot every real answer — and don't get fooled by the imposters.",
  },
  careerPath: {
    title: "Career Path",
    description: "Follow the transfer trail and name the player behind the career.",
  },
  highLow: {
    title: "Higher or Lower",
    description: "Compare the stats — pick which side is higher and keep the chain alive.",
  },
  footballLogic: {
    title: "Football Logic",
    description: "Two pictures, one player — decode the visual riddle.",
  },
  cardDetective: {
    title: "Card Detective",
    description: "Every slot on the card is a locked clue with a price — name the player with the most coins left.",
  },
  statSniper: {
    title: "Closest Wins",
    description: "Ten football numbers — slide to your guess, the closer the better.",
  },
  passChain: {
    title: "Pass Chain",
    description: "Link two players through shared clubs — fewer links score higher.",
  },
  missingXi: {
    title: "Missing XI",
    description: "Three famous line-ups a day — tap a shirt, name the starter.",
  },
  fifaCards: {
    title: "FIFA Cards",
    description: "A gold card, stats only — name the player before the clues run out.",
  },
};

// Hidden from the hub per owner (2026-08-13); routes stay reachable directly.
// fifaCards hidden 2026-09-06: Card Detective replaces it as the card daily.
const HIDDEN_DAILY_TYPES: DailyChallengeType[] = ["clues", "putInOrder", "fifaCards"];

const buildDailyCard = (type: DailyChallengeType): DemoModeCard => ({
  slug: `daily-${type}`,
  title: DAILY_DEMO_COPY[type].title,
  description: DAILY_DEMO_COPY[type].description,
  group: "daily",
  dailyType: type,
});

export const DAILY_DEMO_MODES: DemoModeCard[] = (
  Object.keys(DAILY_DEMO_COPY) as DailyChallengeType[]
)
  .filter((type) => !HIDDEN_DAILY_TYPES.includes(type))
  .map(buildDailyCard);

const HIDDEN_DAILY_MODES: DemoModeCard[] = HIDDEN_DAILY_TYPES.map(buildDailyCard);

/** Every daily challenge, including the two hidden from the demos hub. */
export const ALL_DAILY_DEMO_MODES: DemoModeCard[] = (
  Object.keys(DAILY_DEMO_COPY) as DailyChallengeType[]
).map(buildDailyCard);

// FIFA / FC Universe collection (features/fifa-universe) — card-database
// prototypes, plus the existing FIFA Cards mini-game as its anchor.
export const FIFA_DEMO_MODES: DemoModeCard[] = [...FIFA_MODES];

export const ALL_DEMO_MODES: DemoModeCard[] = [
  ...FEATURED_DEMO_MODES,
  ...MINI_GAME_DEMO_MODES,
  ...FIFA_MODES,
  ...LAB_DEMO_MODES,
  ...DAILY_DEMO_MODES,
  ...HIDDEN_DEMO_MODES,
  ...HIDDEN_MINI_MODES,
  ...HIDDEN_DAILY_MODES,
];

export function findDemoMode(slug: string): DemoModeCard | undefined {
  return ALL_DEMO_MODES.find((mode) => mode.slug === slug);
}

/** A game's title and description in the language of `texts` (useGameTexts); English where that language has none. */
export function modeText(mode: DemoModeCard, texts: GameTexts | undefined): { title: string; description: string } {
  const own = texts?.[mode.slug];
  return { title: own?.title || mode.title, description: own?.description || mode.description };
}
