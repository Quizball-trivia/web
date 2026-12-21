import type { MessageKey } from "@/lib/i18n/messages";

/**
 * Play-time display (IDENTITY-AND-COLLECTION §1.4): under an hour in minutes ("12 min"), under 10 hours in hours and
 * minutes ("3 h 40 min"), above that in hours with one decimal ("42.6 h").
 */

type T = (key: MessageKey, params?: Record<string, string | number>) => string;

export function formatPlayTime(ms: number, t: T, locale: string): string {
  const minutes = Math.max(0, Math.round(ms / 60_000));
  if (minutes < 60) return t("profileCollection.playStats.minutes", { m: minutes.toLocaleString(locale) });
  const hours = ms / 3_600_000;
  if (hours < 10) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m === 0 ? t("profileCollection.playStats.hoursDecimal", { h: h.toLocaleString(locale) }) : t("profileCollection.playStats.hoursMinutes", { h, m });
  }
  return t("profileCollection.playStats.hoursDecimal", { h: (Math.round(hours * 10) / 10).toLocaleString(locale, { maximumFractionDigits: 1 }) });
}

/** The server's game key → the Play page's slug (art, name, link); null where the Play page has no card of its own. */
const SLUG: Readonly<Record<string, string>> = {
  quiz_match: "match",
  football_grid: "mini-football-grid",
  auction: "auction",
  tenable: "tenable",
  shared_player: "shared-player",
  draft: "football-draft",
  darts501: "football-darts-501",
  aproximado: "daily-statSniper",
  minuto: "minuto",
  buscaminas: "buscaminas",
  dato_falso: "dato-falso-futbolero",
  name_chain: "name-chain",
  football_race: "football-horserace",
  conexiones: "conexiones-futboleras",
  pistas: "pistas",
  ultimo: "ultimo",
  countdown: "daily-countdown",
  career_path: "daily-careerPath",
  codenames: "football-codenames",
  guess_the_goal: "guess-the-goal",
  weekend_league: "weekend-league",
};

export const playSlugOf = (game: string): string | null => SLUG[game] ?? null;

/** Names for games the Play page doesn't name by slug. */
export const OWN_NAME: Readonly<Record<string, MessageKey>> = {
  party_quiz: "profileCollection.playStats.games.party_quiz",
  daily_challenges: "profileCollection.playStats.games.daily_challenges",
};

/** Win rate as a whole percent, null when no play had a result. */
export const winRate = (wins: number, decided: number): number | null => (decided > 0 ? Math.round((100 * wins) / decided) : null);
