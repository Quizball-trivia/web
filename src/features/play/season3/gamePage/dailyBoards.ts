"use client";

import { codenamesDailyGame, loadCodenamesBoard } from "@/features/codenames/codenames.daily";
import { codenamesCopy } from "@/features/codenames/codenames.copy";
import { conexionesDailyApi } from "@/features/conexiones/conexiones.daily";
import { conexionesDailyGame } from "@/features/conexiones/conexiones.game";
import { conexionesCopy } from "@/features/conexiones/conexiones.copy";
import { darts501DailyApi } from "@/features/darts501/d501.api";
import { d501Copy } from "@/features/darts501/d501.copy";
import { d501DailyGame } from "@/features/darts501/d501.game";
import { datoFalsoDailyApi } from "@/features/dato-falso/datoFalso.daily";
import { datoFalsoDailyGame } from "@/features/dato-falso/datoFalso.game";
import { footballRaceDailyGame, loadRaceBoard } from "@/features/football-race/race.daily";
import { skyShotBoardScores } from "@/features/sky-shot/skyShot.board";
import { skyShotApi } from "@/features/sky-shot/skyShot.game";
import { tenableDailyGame } from "@/features/tenable/tenable.game";
import { createWordDailyApi, type WordBoard, type WordBoardRow, type WordRunStateBase } from "@/features/wordgames/daily/wordDaily.api";
import { nameChainDailyGame, sharedPlayerDailyGame, type WordDailyGame } from "@/features/wordgames/daily/wordDaily.games";
import { latestDay, releaseDay } from "@/features/wordgames/daily/wordDaily.logic";

/** A game page's small "today's table": where its board comes from and how its points read. */
export interface DailyBoardSpec {
  key: string;
  load: (day: string, locale: string) => Promise<WordBoard>;
  /** The day to ask for: "" lets the server pick an open calendar's newest day; null = no board yet. */
  day: (today: string) => string | null;
  unit?: string;
  formatPoints?: (row: WordBoardRow) => string;
  formatGap?: (mine: number, ahead: number) => string | null;
}

// Ranking modules must not import playable engines or animation UI (as WordDailyPageBoards).
const sharedApi = createWordDailyApi<WordRunStateBase, string, unknown>("/api/v1/shared-player");
const chainApi = createWordDailyApi<WordRunStateBase, string, unknown>("/api/v1/name-chain");
const tenableApi = createWordDailyApi<WordRunStateBase, string, unknown>("/api/v1/tenable");

/** The same day rule as WordDailyLeaderboard: open calendars ask the server, the others take their latest published day. */
const dayOf = (game: WordDailyGame) => (today: string) =>
  game.calendar.publishedDays === "open" ? (today >= game.calendar.contentStart ? "" : null) : latestDay(game.calendar, today);

export function dailyBoardSpec(slug: string, locale: string): DailyBoardSpec | null {
  switch (slug) {
    case "sky-shot":
    {
      const { unit, points, gap } = skyShotBoardScores(locale);
      return { key: slug, load: (day, l) => skyShotApi.leaderboard(day, l), day: () => releaseDay(), unit, formatPoints: points, formatGap: gap };
    }
    case "tenable":
      return { key: slug, load: (day, l) => tenableApi.leaderboard(day, l), day: dayOf(tenableDailyGame(locale)) };
    case "shared-player":
      return { key: slug, load: (day, l) => sharedApi.leaderboard(day, l), day: dayOf(sharedPlayerDailyGame(locale)) };
    case "name-chain":
      return { key: slug, load: (day, l) => chainApi.leaderboard(day, l), day: dayOf(nameChainDailyGame(locale)) };
    case "football-codenames":
      return { key: slug, load: loadCodenamesBoard, day: dayOf(codenamesDailyGame(locale)), unit: codenamesCopy(locale).foundLabel };
    case "dato-falso-futbolero":
      return { key: slug, load: (day, l) => datoFalsoDailyApi.leaderboard(day, l), day: dayOf(datoFalsoDailyGame(locale)) };
    case "conexiones-futboleras":
      return { key: slug, load: (day, l) => conexionesDailyApi.leaderboard(day, l), day: dayOf(conexionesDailyGame(locale)), unit: conexionesCopy(locale).pointsStat };
    case "football-darts-501": {
      const c = d501Copy(locale);
      return { key: slug, load: (day, l) => darts501DailyApi.leaderboard(day, l), day: dayOf(d501DailyGame(locale)), formatPoints: (row) => c.boardPoints(row.checkedOut ?? false, row.darts ?? 0, row.remaining ?? 0) };
    }
    case "football-horserace":
      return { key: slug, load: loadRaceBoard, day: dayOf(footballRaceDailyGame(locale)) };
    default:
      return null;
  }
}
