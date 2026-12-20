import { describe, expect, it } from "vitest";
import { formatValue } from "../aproximado.copy";
import { parseGuess } from "../aproximado.rules";

describe("parseGuess (the first guess is final, so ambiguity is refused, never guessed)", () => {
  it.each([
    ["74500", 0, 74500], ["74.500", 0, 74500], ["74,500", 0, 74500], ["1,234,567", 0, 1234567], ["1.234.567", 1, 1234567],
    ["64,5", 1, 64.5], ["64,50", 1, 64.5], ["1.234,5", 1, 1234.5], ["1,234.5", 1, 1234.5],
    ["007", 0, 7], ["0.125", 3, 0.125], ["1.250", 3, 1.25],
    // French: a space (plain, non-breaking or the narrow one Intl writes) groups thousands, a comma marks decimals.
    ["1\u00a0000", 0, 1000], ["1\u202f234,5", 1, 1234.5],
  ])("%s at precision %i = %d", (raw, precision, value) => expect(parseGuess(raw, precision)).toBe(value));

  it.each([
    ["1.234,5", 0], ["64,55", 1], ["1,,2", 0], ["1,23,456", 0], ["7 4500", 0],
    ["1e3", 0], ["-3", 0], ["abc", 0], ["", 0], ["12,", 1], ["1.234.5", 1], ["99999999", 0],
    ["74.500", 1], ["1234 567", 0], ["64,5 0", 1],
  ])("%s at precision %i is refused", (raw, precision) => expect(parseGuess(raw, precision)).toBeNull());

  it("a broken precision is refused, never guessed", () => {
    expect(parseGuess("12", Number.NaN)).toBeNull();
    expect(parseGuess("1.234", Number.NaN)).toBeNull();
    expect(parseGuess("12", 400)).toBeNull();
  });
});

describe("formatValue", () => {
  it("writes a year without a thousands separator, and groups every other number", () => {
    expect(formatValue(1994, "", 0, "en")).toBe("1994");
    expect(formatValue(1994, "", 0, "de")).toBe("1994");
    expect(formatValue(1994, "fans", 0, "en")).toBe("1,994 fans");
    expect(formatValue(61500, "", 0, "en")).toBe("61,500");
    expect(formatValue(1994, "", 0, "en", true)).toBe("1,994");
  });
});
