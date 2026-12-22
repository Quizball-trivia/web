import { describe, expect, it } from "vitest";

import { STORE_FRAMES } from "@/features/flair/catalog";
import { FLAIR_COPY } from "@/features/flair/copy/all";
import { storeFrameName } from "@/features/flair/copy/frameName";
import { BALL_ITEMS, BUNDLES, CELEBRATION_ITEMS, TIFO_ITEMS } from "../locker";
import { COSMETIC_NAMES, cosmeticName } from "../cosmeticNames";

const LOCALES = Object.keys(COSMETIC_NAMES) as (keyof typeof COSMETIC_NAMES)[];
const IDS = {
  celebration: CELEBRATION_ITEMS.map((i) => i.id),
  tifo: TIFO_ITEMS.map((i) => i.id),
  ball: BALL_ITEMS.map((i) => i.id),
  bundle: BUNDLES.map((b) => b.id),
};
const GEORGIAN = /[ა-ჿ]/;

describe("Kick Off cosmetic names", () => {
  it.each(LOCALES)("%s names every shop item and bundle, and nothing else", (locale) => {
    for (const [kind, ids] of Object.entries(IDS) as [keyof typeof IDS, string[]][]) {
      expect(Object.keys(COSMETIC_NAMES[locale][kind]).sort(), `${locale} ${kind}`).toEqual([...ids].sort());
      for (const id of ids) expect(COSMETIC_NAMES[locale][kind][id]?.trim(), `${locale} ${kind} ${id}`).toBeTruthy();
    }
  });

  it("Georgian names are in Georgian script (the brand aside); French uses typographic apostrophes", () => {
    for (const [kind, names] of Object.entries(COSMETIC_NAMES.ka)) {
      for (const [id, name] of Object.entries(names)) if (id !== "quizball") expect(name, `${kind} ${id}`).toMatch(GEORGIAN);
    }
    for (const names of Object.values(COSMETIC_NAMES.fr)) for (const name of Object.values(names)) expect(name).not.toContain("'");
  });

  it("falls back to English, and knows nothing of other ids", () => {
    expect(cosmeticName("celebration", "classic", "en")).toBe("Classic Jump");
    expect(cosmeticName("celebration", "classic", "ka")).toBe("კლასიკური ნახტომი");
    expect(cosmeticName("ball", "classic", "de")).toBe("Klassiker");
    expect(cosmeticName("bundle", "partyMoves", "xx")).toBe("Party Moves");
    expect(cosmeticName("tifo", "tifo-from-the-future", "fr")).toBeNull();
  });
});

describe("store frame names", () => {
  it("every store frame is named in every language", () => {
    for (const locale of ["de", "el", "es", "fr", "it", "id", "ar", "ka", "pt", "ru", "tr"] as const) {
      for (const frame of STORE_FRAMES) {
        const name = storeFrameName(frame.id, FLAIR_COPY[locale]);
        expect(name, `${locale} ${frame.id}`).toBeTruthy();
        if (locale === "ka") expect(name, frame.id).toMatch(GEORGIAN);
        if (locale === "fr") expect(name, frame.id).not.toContain("'");
      }
    }
    expect(storeFrameName("frame_georgia", FLAIR_COPY.en)).toBe("Düsseldorf '81");
  });
});
