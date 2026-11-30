import { describe, expect, it } from "vitest";
import { CODENAMES_CALENDAR } from "@/features/codenames/codenames.daily";
import { CONEXIONES_CALENDAR } from "@/features/conexiones/conexiones.game";
import { D501_CALENDAR } from "@/features/darts501/d501.game";
import { DATO_FALSO_CALENDAR } from "@/features/dato-falso/datoFalso.game";
import { FOOTBALL_RACE_CALENDAR } from "@/features/football-race/race.daily";
import { isClosedDay, isLiveDay, lastDayOf, latestDay, NAME_CHAIN_CALENDAR, OPEN_END, playableDays, puzzleNumber, SHARED_PLAYER_CALENDAR, type WordDailyCalendar } from "../wordDaily.logic";

const calendar: WordDailyCalendar = { contentStart: "2026-03-10", rankedStart: "2026-03-12", publishedDays: 5 };

describe("a word-game daily's calendar", () => {
  it("numbers the days from the first board", () => {
    expect(puzzleNumber(calendar, "2026-03-10")).toBe(1);
    expect(puzzleNumber(calendar, "2026-03-14")).toBe(5);
    expect(lastDayOf(calendar)).toBe("2026-03-14");
  });

  it("has no board before the first day and stays on the last one after the run of boards", () => {
    expect(latestDay(calendar, "2026-03-09")).toBeNull();
    expect(latestDay(calendar, "2026-03-12")).toBe("2026-03-12");
    expect(latestDay(calendar, "2026-04-01")).toBe("2026-03-14");
  });

  it("lists every day a player may open, newest first, never ahead of today", () => {
    expect(playableDays(calendar, "2026-03-09")).toEqual([]);
    expect(playableDays(calendar, "2026-03-12")).toEqual(["2026-03-12", "2026-03-11", "2026-03-10"]);
    expect(playableDays(calendar, "2026-04-01")).toHaveLength(5);
  });

  it("ranks only today's board, from the first ranked day to the last published one", () => {
    expect(isLiveDay(calendar, "2026-03-11", "2026-03-11")).toBe(false);
    expect(isLiveDay(calendar, "2026-03-12", "2026-03-12")).toBe(true);
    expect(isLiveDay(calendar, "2026-03-12", "2026-03-13")).toBe(false);
    expect(isLiveDay(calendar, "2026-03-15", "2026-03-15")).toBe(false);
  });

  it("opens a board to guests once its day is over", () => {
    expect(isClosedDay("2026-03-11", "2026-03-12")).toBe(true);
    expect(isClosedDay("2026-03-12", "2026-03-12")).toBe(false);
  });
});

describe("an open-ended word-game daily's calendar", () => {
  const open: WordDailyCalendar = { ...calendar, publishedDays: "open" };

  it("has no fixed last day: today is the newest board, the seeded days are the only end", () => {
    expect(lastDayOf(open)).toBe(OPEN_END);
    expect(latestDay(open, "2026-03-09")).toBeNull();
    expect(latestDay(open, "2027-06-01")).toBe("2027-06-01");
    expect(playableDays(open, "2026-03-20")).toHaveLength(11);
    expect(isLiveDay(open, "2027-06-01", "2027-06-01")).toBe(true);
    expect(isLiveDay(open, "2027-05-31", "2027-06-01")).toBe(false);
  });

  it("is the calendar of Dato Falso, Conexiones, Shared Player, Name Chain, Codenames, Football Race and Darts 501", () => {
    const calendars = { DATO_FALSO_CALENDAR, CONEXIONES_CALENDAR, SHARED_PLAYER_CALENDAR, NAME_CHAIN_CALENDAR, CODENAMES_CALENDAR, FOOTBALL_RACE_CALENDAR, D501_CALENDAR };
    for (const [name, c] of Object.entries(calendars)) expect([name, c.publishedDays]).toEqual([name, "open"]);
    // Past the old fixed caps (Dato Falso 12-05, Conexiones 12-09, Shared Player/Name Chain 12-19, Codenames 12-24, Race 12-31).
    for (const c of Object.values(calendars)) expect(latestDay(c, "2027-01-15")).toBe("2027-01-15");
    expect(isLiveDay(DATO_FALSO_CALENDAR, "2026-12-10", "2026-12-10")).toBe(true);
    expect(isLiveDay(CONEXIONES_CALENDAR, "2026-12-13", "2026-12-13")).toBe(true);
  });
});
