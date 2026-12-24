import type { WordBoardRow } from "@/features/wordgames/daily/wordDaily.api";
import type { Locale } from "@/lib/i18n/locale-config";
import { skyShotCopy } from "./skyShot.copy";
import { heightGapText, heightText } from "./skyShot.logic";

/** How Longshot's ranking tables write a score: as the height reached, the same figure as in the game. */
export const skyShotBoardScores = (locale: string) => ({
  unit: skyShotCopy(locale).height,
  points: (row: WordBoardRow) => heightText(row.score, locale as Locale),
  gap: (mine: number, ahead: number) => heightGapText(mine, ahead, locale as Locale),
});
