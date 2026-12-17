import { describe, expect, it } from "vitest";
import { CONTENT_START, LAST_DAY, PUBLISHED_DAYS, addDays, isLiveDay, parseMinute, playableDays, puzzleNumber } from "../minuto.logic";

describe("minuto logic", () => {
  it("reads a whole minute or added time typed as 90+3, and refuses anything else", () => {
    expect(parseMinute("٩٠+٣")).toBe(93);
    expect(parseMinute("۴۵ + ۲")).toBe(47);
    expect(parseMinute("٩٠++٣")).toBeNull();
    expect(parseMinute("93")).toBe(93);
    expect(parseMinute(" 90 + 3 ")).toBe(93);
    expect(parseMinute("45+2")).toBe(47);
    expect(parseMinute("1")).toBe(1);
    expect(parseMinute("130")).toBe(130);
    for (const bad of ["", "0", "131", "12.5", "-3", "abc", "90++3", "120+11"]) expect(parseMinute(bad)).toBeNull();
  });

  it("mirrors the backend calendar: numbered from the first content day, never a future day", () => {
    expect(puzzleNumber(CONTENT_START)).toBe(1);
    expect([PUBLISHED_DAYS, LAST_DAY]).toEqual(["open", "9999-12-31"]);
    expect(playableDays(addDays(CONTENT_START, 2))).toEqual([addDays(CONTENT_START, 2), addDays(CONTENT_START, 1), CONTENT_START]);
    expect(playableDays(addDays(CONTENT_START, -1))).toEqual([]);
    expect(isLiveDay(CONTENT_START, CONTENT_START)).toBe(false);
  });
});
