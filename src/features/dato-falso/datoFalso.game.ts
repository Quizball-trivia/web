import type { WordDailyGame } from "@/features/wordgames/daily/wordDaily.games";
import type { WordDailyCalendar } from "@/features/wordgames/daily/wordDaily.logic";
import { datoFalsoCopy } from "./datoFalso.copy";

/** Same calendar as the backend (dato-falso.days.ts): open-ended, a day exists once it is seeded. */
export const DATO_FALSO_CALENDAR: WordDailyCalendar = { contentStart: "2026-10-17", rankedStart: "2026-10-19", publishedDays: "open" };

export const datoFalsoDailyGame = (locale: string): WordDailyGame => {
  const c = datoFalsoCopy(locale);
  return { modeId: "datoFalso", route: "/dato-falso-futbolero", roomGame: "dato_falso", brand: c.brand, hero: "/assets/demos/game-modes/dato-falso.webp", calendar: DATO_FALSO_CALENDAR, tag: c.tag, lines: c.lines };
};
