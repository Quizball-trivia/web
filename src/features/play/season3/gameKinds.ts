import { colors } from "@/lib/colors";
import type { MessageKey } from "@/lib/i18n/messages";
import { isQuickByDuration } from "./gameDurations";

/** What kind of game a card is (what you do in it): the Season 3 Play page sections. */
export type GameKind = "player" | "lists" | "numbers" | "squads" | "board" | "quiz" | "coins";

/** Section order. */
export const GAME_KINDS: readonly GameKind[] = ["player", "lists", "numbers", "squads", "board", "quiz", "coins"];

const KIND_BY_SLUG: Record<string, GameKind> = {
  // Guess the player
  pistas: "player",
  "daily-careerPath": "player",
  "daily-cardDetective": "player",
  "shared-player": "player",
  "daily-passChain": "player",
  "lab-missing-xi": "player",
  "mini-guess-the-goal": "player",
  // Lists & grids
  tenable: "lists",
  "conexiones-futboleras": "lists",
  "mini-football-grid": "lists",
  buscaminas: "lists",
  "name-chain": "lists",
  "football-codenames": "lists",
  // Numbers
  "football-darts-501": "numbers",
  "daily-statSniper": "numbers",
  minuto: "numbers",
  "football-horserace": "numbers",
  // Transfers & squads
  "football-draft": "squads",
  auction: "squads",
  // Board & tactics
  "football-treble": "board",
  "football-chess": "board",
  // Quiz
  match: "quiz",
  friendly: "quiz",
  "daily-trueFalse": "quiz",
  "dato-falso-futbolero": "quiz",
  "daily-countdown": "quiz",
  "daily-moneyDrop": "quiz",
  // Play for coins
  "mini-final-third": "coins",
  "mini-squad-spin": "coins",
};

/** A game nobody has sorted yet reads as a quiz rather than disappearing from the page. */
export function kindOf(slug: string): GameKind {
  return KIND_BY_SLUG[slug] ?? "quiz";
}

export const KIND_COLOR: Record<GameKind, string> = {
  player: colors.blue.brand,
  lists: colors.red.mid,
  numbers: colors.purple.base,
  squads: colors.green.base,
  board: colors.blue.base,
  quiz: colors.orange.base,
  coins: colors.yellow.base,
};

/** Colour of a kind's label and section dot: brand blue for every kind (owner 12-08); KIND_COLOR stays for the snapshot glow. */
export const KIND_LABEL_COLOR = colors.blue.brand;

/** Translation key of each kind's name (playSeason3.kind.*). */
export const KIND_LABEL_KEY: Record<GameKind, MessageKey> = {
  player: "playSeason3.kind.player",
  lists: "playSeason3.kind.lists",
  numbers: "playSeason3.kind.numbers",
  squads: "playSeason3.kind.squads",
  board: "playSeason3.kind.board",
  quiz: "playSeason3.kind.quiz",
  coins: "playSeason3.kind.coins",
};

/** Games you can play on your own (a solo daily, a solo run or a round against the house). */
const SOLO = new Set([
  "pistas", "daily-careerPath", "daily-cardDetective", "shared-player", "daily-passChain", "lab-missing-xi",
  "mini-guess-the-goal", "tenable", "conexiones-futboleras", "mini-football-grid", "buscaminas", "name-chain",
  "football-codenames", "football-darts-501", "daily-statSniper", "minuto", "football-horserace", "football-draft",
  "daily-trueFalse", "dato-falso-futbolero", "daily-countdown", "daily-moneyDrop", "mini-final-third", "mini-squad-spin",
  // Against the computer: Treble's bots now, Football Chess's practice match when it ships.
  "football-treble", "football-chess",
]);

/** Games you can play in a room or match with friends. */
const WITH_FRIENDS = new Set([
  "match", "friendly", "auction", "mini-football-grid", "football-codenames", "tenable", "conexiones-futboleras",
  "name-chain", "shared-player", "football-darts-501", "daily-statSniper", "football-horserace", "football-draft",
  "dato-falso-futbolero", "football-treble",
]);

/** "Under 5 min": decided by measured play times (gameDurations.ts), not by hand. */
export const isQuick = (slug: string): boolean => isQuickByDuration(slug);
export const isSolo = (slug: string): boolean => SOLO.has(slug);
export const playsWithFriends = (slug: string): boolean => WITH_FRIENDS.has(slug);
