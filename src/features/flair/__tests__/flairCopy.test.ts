import { describe, expect, it } from "vitest";

import { FLAIR_COPY } from "../copy/all";

const MAX_TITLE_LENGTH = 20;

type Leaf = Record<string, string>;

/** Flattens a nested copy object into "a.b.c" -> string. */
function flatten(value: unknown, prefix = "", out: Leaf = {}): Leaf {
  if (typeof value === "string") {
    out[prefix] = value;
    return out;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, prefix ? `${prefix}.${key}` : key, out);
    }
    return out;
  }
  throw new Error(`Unexpected non-string leaf at "${prefix}"`);
}

const placeholders = (text: string): string[] => (text.match(/\{[^}]*\}/g) ?? []).slice().sort();

const en = flatten(FLAIR_COPY.en);
const enKeys = Object.keys(en).sort();
const locales = Object.keys(FLAIR_COPY).filter((locale) => locale !== "en");

describe("flair copy", () => {
  it("covers all supported locales", () => {
    expect(Object.keys(FLAIR_COPY).sort()).toEqual(["ar", "de", "el", "en", "es", "fr", "id", "it", "ka", "pt", "ru", "tr"]);
  });

  describe.each(locales)("%s", (locale) => {
    const copy = flatten(FLAIR_COPY[locale as keyof typeof FLAIR_COPY]);

    it("has exactly the same keys as en at every depth", () => {
      expect(Object.keys(copy).sort()).toEqual(enKeys);
    });

    it("keeps the same {placeholders} as en in every string", () => {
      const mismatched = enKeys.filter((key) => JSON.stringify(placeholders(copy[key] ?? "")) !== JSON.stringify(placeholders(en[key])));
      expect(mismatched).toEqual([]);
    });

    it(`keeps every title within ${MAX_TITLE_LENGTH} characters once placeholders are removed`, () => {
      const tooLong = Object.entries(copy)
        .filter(([key]) => key.startsWith("titles."))
        .map(([key, text]) => ({ key, text, length: Array.from(text.replace(/\{[^}]*\}/g, "")).length }))
        .filter(({ length }) => length > MAX_TITLE_LENGTH);
      expect(tooLong).toEqual([]);
    });

    it("has no empty strings", () => {
      const empty = Object.entries(copy)
        .filter(([, text]) => text.trim() === "")
        .map(([key]) => key);
      expect(empty).toEqual([]);
    });
  });

  it("names the rank tiers exactly as the app's messages do, in every language", async () => {
    for (const locale of Object.keys(FLAIR_COPY) as Array<keyof typeof FLAIR_COPY>) {
      const messages = (await import(`@/messages/${locale}.json`)).default as { tiers: Record<string, string> };
      expect(FLAIR_COPY[locale].tiers).toEqual(messages.tiers);
    }
  });

  it("en titles respect the same length limit", () => {
    const tooLong = Object.entries(en)
      .filter(([key]) => key.startsWith("titles."))
      .filter(([, text]) => Array.from(text.replace(/\{[^}]*\}/g, "")).length > MAX_TITLE_LENGTH)
      .map(([key]) => key);
    expect(tooLong).toEqual([]);
  });
});
