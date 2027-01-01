import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { publicLanguageHref } from "@/components/i18n/PublicLanguageLink";
import { BROWSER_TOYS } from "../browser-toys";
import { LOCALIZED_SLUGS, PUBLIC_GAMES_FOLDER } from "../game-page-routes";

it("each small game has its page file and its picture, in its language's folder, at no catalogue game's address", () => {
  const taken = new Set(Object.values(LOCALIZED_SLUGS).map((slugs) => slugs.tr));
  for (const toy of BROWSER_TOYS) {
    const [, locale, folder, slug] = toy.path.split("/");
    expect(locale).toBe(toy.locale);
    expect(folder).toBe(PUBLIC_GAMES_FOLDER[toy.locale]);
    expect(taken.has(slug)).toBe(false);
    expect(existsSync(`src/app/[locale]/(hub)/(default-shell)/${folder}/${slug}/page.tsx`)).toBe(true);
    expect(existsSync(`public${toy.picture}`)).toBe(true);
  }
});
it("the language menu leads from a small game to that language's games, not to a page that is not there", () => {
  expect(publicLanguageHref("/tr/futbol-oyunlari/kaleci-oyunu", "", "en")).toBe("/en");
  expect(publicLanguageHref("/tr/futbol-oyunlari/kaleci-oyunu", "", "tr")).toBe("/tr/futbol-oyunlari/kaleci-oyunu");
});
