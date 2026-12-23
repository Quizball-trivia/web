import { describe, expect, it } from "vitest";
import { ALL_DEMO_MODES, modeText } from "@/features/demos/demoModes";
import type { GameTexts } from "@/features/demos/texts/types";
import { DAILY_RUN_SLUGS } from "@/features/play/playCards";
import { GAME_PAGE_DETAILS } from "@/lib/seo/game-page-details";
import { GAME_PAGES } from "@/lib/seo/game-pages";
import { homepageCards } from "@/lib/seo/public-game-links";
import { codenamesCopy } from "../codenames.copy";

const LOCALES = ["en", "es", "tr", "ru", "ka", "pt", "de", "fr", "el", "it", "id", "ar"] as const;
type Locale = (typeof LOCALES)[number];

/** A picture or a choice of board, as each language says it. */
const GONE: Record<Locale, RegExp> = {
  en: /picture|drawing/i, es: /imagen|imágen|dibujo/i, tr: /resim|çizim/i, ru: /картин|рисун/i, ka: /სურათ|ნახატ/, pt: /imagem|imagens|desenho/i,
  de: /\bbild(er|ern)?\b|zeichnung/i, fr: /image|dessin/i, el: /εικόν|σχέδι|σκίτσ|αγγλικ/i, it: /immagin|disegn/i, id: /gambar/i, ar: /صور|رسم/,
};

const page = GAME_PAGES.find((p) => p.slug === "football-codenames")!;
const mode = ALL_DEMO_MODES.find((m) => m.slug === "football-codenames")!;

async function texts(locale: Locale): Promise<Record<string, string>> {
  const seo = page.copy[locale];
  const messages = (await import(`@/messages/${locale}.json`)).default as { play: Record<string, string>; friend: Record<string, string> };
  const own = locale === "en" ? undefined : (Object.values(await import(`@/features/demos/texts/${locale}.ts`))[0] as GameTexts);
  const c = codenamesCopy(locale);
  return {
    metaTitle: seo.metaTitle, metaDescription: seo.metaDescription, title: seo.title, intro: seo.intro, reward: seo.reward, howToPlay: seo.howToPlay.join("\n"),
    details: GAME_PAGE_DETAILS["football-codenames"]![locale]!.join("\n"),
    playSubtitle: messages.play.codenamesSubtitle, room: messages.friend.roomCodenamesDescription, playCard: modeText(mode, own).description,
    rules: c.modal.rulesList.join("\n"), start: [c.words.tag, ...c.words.lines, c.words.practiceTag].join("\n"),
  };
}

describe("Codenames is words only", () => {
  it.each(LOCALES)("no %s text promises pictures", async (locale) => {
    for (const [place, text] of Object.entries(await texts(locale))) {
      expect(text, place).toBeTruthy();
      expect(text, place).not.toMatch(GONE[locale]);
    }
  });

  it("is listed and marked as a daily", () => {
    expect(homepageCards("daily").map((g) => g.slug)).toContain("football-codenames");
    expect(DAILY_RUN_SLUGS.has("football-codenames")).toBe(true);
  });
});
