import { footballGridAssetUrl } from "@/lib/football-grid/assets";

export const ART = "/assets/games/tablero";
export const SQUARE_ART: Record<string, string> = {
  start: `${ART}/icons/new-season.webp`, jail: `${ART}/icons/suspended.webp`, market: `${ART}/icons/transfer-window.webp`,
  toJail: `${ART}/icons/straight-red.webp`, challenge: `${ART}/icons/challenge.webp`, luck: `${ART}/icons/lucky-break.webp`,
  badLuck: `${ART}/icons/injury.webp`, legend: `${ART}/icons/legends.webp`,
};
export const TROPHY_ART = [`${ART}/trophies/trophy-cup.webp`, `${ART}/trophies/trophy-league.webp`, `${ART}/trophies/trophy-champions.webp`];
/** The same three trophies as flat silhouettes: not won yet. */
export const TROPHY_LOCKED = [`${ART}/trophies/trophy-cup-locked.webp`, `${ART}/trophies/trophy-league-locked.webp`, `${ART}/trophies/trophy-champions-locked.webp`];
const LEAGUE_LOGO: Record<string, string> = {
  ENG: "premier-league", ESP: "la-liga", ITA: "serie-a", GER: "bundesliga", FRA: "ligue-1", BRA: "brasileirao", ARG: "argentine-primera", SAU: "saudi-pro-league",
};
/** The league's logo from the Football Grid pack (same files the FIFA-card game shows); null for leagues it does not have. */
export const leagueLogo = (league: string): string | null => (LEAGUE_LOGO[league] ? footballGridAssetUrl(`/assets/football-grid/leagues/${LEAGUE_LOGO[league]}.png`) : null);
