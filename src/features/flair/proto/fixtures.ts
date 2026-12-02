/**
 * /dev/flair fixtures: invented players and badge states only. No quiz content, no real accounts, no brands.
 */

import type { AvatarCustomization } from "@/types/game";
import type { BadgeArt, Grade } from "../BadgeMedal";
import type { PlayerTitleValue, Tier } from "../catalog";
import type { FrameRef } from "../FlairFrame";

export const LOOKS: Record<string, AvatarCustomization> = {
  green: { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" },
  red: { skin: "skin_male_dark", jersey: "jersey_red", hair: "hair_short_twists", shorts: "shorts_navy", socks: "socks_navy" },
  blue: { skin: "skin_male_dark_alt", jersey: "jersey_blue", hair: "hair_boy_basic", shorts: "shorts_black", socks: "socks_black" },
  yellow: { skin: "skin_male_white_alt", jersey: "jersey_yellow", hair: "hair_high_afro" },
};

export const wlFrame = (place: 1 | 2 | 3): FrameRef => ({
  kind: "wl",
  place,
  stamp: { top: "Weekend League · 15 Nov", bottom: ["Champion", "Runner-up", "Third"][place - 1] },
});

export const seasonFrame = (tier: Tier, season = 3, game = "Quiz Match"): FrameRef => ({
  kind: "season",
  tier,
  season,
  stamp: { top: `S${season} · ${game}`, bottom: tier === "Starting11" ? "Starting 11" : tier },
});

export interface FixturePlayer {
  name: string;
  tier: Tier;
  rp: number;
  frame: FrameRef;
  title: PlayerTitleValue | null;
  look: AvatarCustomization;
  country: string;
  bot?: boolean;
}

export const PLAYERS = {
  orla: { name: "ORLA_VANCE", tier: "Captain", rp: 1842, frame: { kind: "store", id: "frame_georgia" }, title: { kind: "prestige", text: "Party Starter" }, look: LOOKS.red, country: "GE" },
  kai: { name: "KAI_MERIDIAN", tier: "Key Player", rp: 1712, frame: seasonFrame("Starting11"), title: { kind: "prestige", text: "Never Over" }, look: LOOKS.blue, country: "PT" },
  branko: { name: "BRANKO_7", tier: "World-Class", rp: 2096, frame: wlFrame(1), title: { kind: "prestige", text: "Weekend Champion" }, look: LOOKS.green, country: "RS" },
  tessa: { name: "TESSA_LOOP", tier: "Starting11", rp: 1498, frame: { kind: "store", id: "frame_turkey" }, title: null, look: LOOKS.yellow, country: "TR" },
  milo: { name: "MILO_DRIFT", tier: "Rotation", rp: 1288, frame: { kind: "tier", tier: "Rotation" }, title: null, look: LOOKS.green, country: "BR" },
  rufus: { name: "RUFUS_K", tier: "Bench", rp: 1130, frame: { kind: "store", id: "frame_kickabout" }, title: null, look: LOOKS.blue, country: "DE", bot: true },
} satisfies Record<string, FixturePlayer>;

export type Family = "classics" | "events" | "quiz_match" | "specialist" | "streaks" | "season";
export const FAMILIES: { id: Family; label: string }[] = [
  { id: "classics", label: "Classics" },
  { id: "events", label: "Events" },
  { id: "quiz_match", label: "Quiz Match" },
  { id: "specialist", label: "Specialist" },
  { id: "streaks", label: "Streaks" },
  { id: "season", label: "Season" },
];

export interface FixtureBadge {
  id: string;
  name: string;
  family: Family;
  art: BadgeArt;
  grade: Grade;
  earned: boolean;
  /** Where it came from / what it needs, always shown. */
  rule: string;
  detail?: string;
  /** Progress to the next grade (or to unlock). */
  progress?: [number, number];
  pip?: string;
}

export const BADGES: FixtureBadge[] = [
  { id: "debut_match", name: "Debut Match", family: "classics", art: { classic: "debut_match" }, grade: "single", earned: true, rule: "Play your first match", detail: "Legacy record" },
  { id: "hat_trick_hero", name: "Hat-Trick Hero", family: "classics", art: { classic: "hat_trick_hero" }, grade: "single", earned: true, rule: "Classic", detail: "12 Jun 2026" },
  { id: "lightning_counter", name: "Lightning Counter", family: "classics", art: { classic: "lightning_counter" }, grade: "single", earned: true, rule: "Classic", detail: "3 Jul 2026" },
  { id: "clean_sheet", name: "Clean Sheet", family: "classics", art: { classic: "clean_sheet" }, grade: "single", earned: false, rule: "Classic" },
  { id: "winning_streak", name: "Winning Streak", family: "classics", art: { classic: "winning_streak" }, grade: "single", earned: true, rule: "Classic", detail: "Legacy record" },
  { id: "multiplayer_master", name: "Multiplayer Master", family: "classics", art: { classic: "multiplayer_master" }, grade: "single", earned: true, rule: "Classic", detail: "9 Sep 2026" },
  { id: "trophy_collector", name: "Trophy Collector", family: "classics", art: { classic: "trophy_collector" }, grade: "single", earned: false, rule: "Classic" },
  { id: "wl-1", name: "Weekend Champion", family: "events", art: { glyph: "wl" }, grade: "gold", earned: true, rule: "Win a Weekend League", detail: "15 Nov · 4 Oct", pip: "×2" },
  { id: "wl-2", name: "Weekend Runner-up", family: "events", art: { glyph: "wl" }, grade: "silver", earned: true, rule: "2nd in a Weekend League", detail: "25 Oct" },
  { id: "wl-3", name: "Weekend Third", family: "events", art: { glyph: "wl" }, grade: "bronze", earned: false, rule: "3rd in a Weekend League" },
  { id: "wc-1", name: "Season 1 World Cup", family: "events", art: { glyph: "worldcup" }, grade: "silver", earned: true, rule: "Top 3 in the Season 1 World Cup", detail: "2nd place" },
  { id: "board-1", name: "No.1 · Georgia · S2", family: "season", art: { glyph: "board" }, grade: "gold", earned: true, rule: "Top 3 of a season country board", detail: "Season 2" },
  { id: "board-3", name: "No.3 · Club board · S2", family: "season", art: { glyph: "board" }, grade: "bronze", earned: false, rule: "Top 3 of a season club board" },
  { id: "perfect", name: "Perfect Match", family: "quiz_match", art: { glyph: "perfect" }, grade: "bronze", earned: true, rule: "Every answer right first time, no helplines", progress: [3, 5], pip: "1" },
  { id: "comeback", name: "Comeback", family: "quiz_match", art: { glyph: "comeback" }, grade: "silver", earned: true, rule: "Win from 2 goals down, no helplines", progress: [7, 25], pip: "5" },
  { id: "spec-history", name: "Specialist · History", family: "specialist", art: { glyph: "specialist" }, grade: "silver", earned: true, rule: "100+ faced in a category at 70 %+", detail: "74 % of 132" },
  { id: "spec-rules", name: "Specialist · Rules", family: "specialist", art: { glyph: "specialist" }, grade: "bronze", earned: false, rule: "30+ faced in a category at 60 %+", progress: [22, 30] },
  { id: "onfire-7", name: "On Fire · 7", family: "streaks", art: { glyph: "onfire" }, grade: "bronze", earned: true, rule: "7 days in a row you finished a daily", pip: "7" },
  { id: "onfire-30", name: "On Fire · 30", family: "streaks", art: { glyph: "onfire" }, grade: "silver", earned: true, rule: "30 days in a row you finished a daily", pip: "30" },
  { id: "onfire-100", name: "On Fire · 100", family: "streaks", art: { glyph: "onfire" }, grade: "gold", earned: false, rule: "100 days in a row you finished a daily", progress: [41, 100] },
];

export const BADGE_BY_ID = Object.fromEntries(BADGES.map((b) => [b.id, b])) as Record<string, FixtureBadge>;

/** The fixture player's 3 pins, in order: pin 1 is the one match cards show. */
export const PINS = ["comeback", "wl-1", "onfire-30"].map((id) => BADGE_BY_ID[id]);

export const STREAK = { current: 12, best: 41 };
