import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import fontAssets from "../word-game-font-assets.json";
import { isWordGameLandingPath, wordGameFontPreloads } from "../word-game-critical-assets";

describe("word-game font discovery", () => {
  it.each(["/ka/football-games/played-for-both-clubs"])("keeps %s in the word shell while letting CSS discover required fonts", (url) => {
    expect(isWordGameLandingPath(url)).toBe(true);
    expect(wordGameFontPreloads(url)).toEqual([]);
  });

  it.each(["/tr/futbol-oyunlari/ortak-futbolcu-oyunu/"])("also discovers Turkish glyphs early on %s", (url) => {
    const urls = wordGameFontPreloads(url);
    expect(urls).toHaveLength(8);
    expect(urls.filter((value) => value.includes("latin-ext"))).toHaveLength(4);
  });

  it.each(["/en", "/en/football-games/football-name-chain-extra"])("does not preload speculative fonts on %s", (url) => {
    expect(wordGameFontPreloads(url)).toEqual([]);
  });

  it("preserves all original Poppins weights/subsets, CSS rules and license", () => {
    const css = readFileSync(path.join(process.cwd(), "src/styles/poppins.css"), "utf8");
    expect(Object.keys(fontAssets)).toHaveLength(18);
    for (const weight of [400, 500, 600, 700, 800, 900]) {
      const original = readFileSync(path.join(process.cwd(), `node_modules/@fontsource/poppins/${weight}.css`), "utf8");
      const normalize = (value: string) => value.replace(/url\([^)]+\)/g, "url(ASSET)").trim();
      expect(normalize(css)).toContain(normalize(original));
    }
    for (const url of Object.values(fontAssets)) {
      const bytes = readFileSync(path.join(process.cwd(), "public", url));
      expect(url).toContain(`.${createHash("sha256").update(bytes).digest("hex").slice(0, 12)}.woff2`);
    }
    expect(readFileSync(path.join(process.cwd(), "public/assets/fonts/poppins/LICENSE.txt"), "utf8")).toContain("SIL OPEN FONT LICENSE");
  });
});
