import { useCallback, useMemo } from "react";
import { dayLink } from "./dayAddress";
import { isClosedDay, releaseDay } from "./wordDaily.logic";
import type { WordDailyGame } from "./wordDaily.games";
import type { WordBoard } from "./wordDaily.api";

/** The game with the way back to a day a friend sent: who has to sign in for it comes back to that very day, of that country. A day that is over needs no account, and who signs in from it is told "to play today". */
export function useLinkedGame(game: WordDailyGame, initialDay?: string | null, initialCountry?: string | null): WordDailyGame {
  return useMemo(() => (initialDay && initialCountry && !isClosedDay(initialDay, releaseDay()) ? { ...game, route: `${game.route}?${dayLink(initialDay, initialCountry)}` } : game), [game, initialDay, initialCountry]);
}

/** The table of the run's own day, whatever the server would give somebody who starts now. `country`: whose day the run is of, where countries have days. */
export function useRunTable(leaderboard: (day: string, locale: string, country?: string) => Promise<WordBoard>, country: string | undefined, day: string | null) {
  return useCallback((asked: string, locale: string) => leaderboard(country && day ? day : asked, locale, country), [leaderboard, country, day]);
}
