import { describe, expect, it } from "vitest";
import { aproximadoCopy } from "../aproximado.copy";

const LOCALES = ["en", "es", "pt", "de", "fr", "it", "ru", "tr", "el", "ar", "ka", "id"];

describe("room command errors", () => {
  it.each(LOCALES)("%s: an answer that arrives after the turn moved on gets its own message, and a re-sent attempt inside the turn is not told the turn ended", (locale) => {
    const errors = aproximadoCopy(locale).errors as Record<string, string>;
    for (const code of ["stale_turn", "stale_attempt", "not_your_turn", "stale"]) {
      expect(errors[code]).toBeTruthy();
      expect(errors[code]).not.toBe(errors.default);
    }
    expect(errors.stale_attempt).not.toBe(errors.stale_turn);
  });
});
