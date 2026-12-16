import { afterEach, expect, it, vi } from "vitest";
import { getDailyChallengeCopy, getDailyChallengeLocale } from "../dailyChallenge";
import { LOCALES } from "../locale";

vi.mock("@/utils/storage", () => ({
  STORAGE_KEYS: { LOCALE: "locale" },
  storage: { get: () => "es" },
}));

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

it("uses the public page language for practice labels even with another saved language", () => {
  window.history.replaceState(null, "", "/it/giochi-di-calcio/vero-o-falso-calcio");
  expect(getDailyChallengeCopy().correctAnswers).toBe("Risposte corrette");
});

it.each(LOCALES)("honors an explicit /%s route", (locale) => {
  window.history.replaceState(null, "", "/" + locale + "/");
  expect(getDailyChallengeLocale()).toBe(locale);
});

it("keeps the saved language on unprefixed app routes", () => {
  window.history.replaceState(null, "", "/daily/challenges");
  expect(getDailyChallengeCopy().correctAnswers).toBe("Respuestas correctas");
});
