import { describe, expect, it } from "vitest";
import { DARK_INK, LIGHT_INK, PALETTE, READABLE, contrast, hexToHsv, hsvToHex, inkFor, mainColours, parseHex } from "../lib/colour";

describe("board colours", () => {
  it("reads a hex code however it is typed, and nothing else", () => {
    expect(["1645ff", " #1645FF ", "#14f"].map(parseHex)).toEqual(["#1645FF", "#1645FF", "#1144FF"]);
    expect(["", "#16", "#1645FG", "blue", "#1645FF0"].map(parseHex)).toEqual([null, null, null, null, null]);
  });
  it("gives the same colour back after hue, saturation and brightness", () => {
    for (const hex of [...PALETTE.map((colour) => colour.hex), "#000000", "#010203", "#00FF00", "#FF00FE"]) expect(hsvToHex(hexToHsv(hex))).toBe(hex);
  });
  it("always letters a board so that it can be read, and in white where that works", () => {
    for (let h = 0; h < 360; h += 15) for (const s of [0, 0.5, 1]) for (const v of [0, 0.4, 0.8, 1]) {
      const bg = hsvToHex({ h, s, v });
      expect(contrast(inkFor(bg), bg), bg).toBeGreaterThanOrEqual(READABLE);
    }
    expect([inkFor("#1645FF"), inkFor("#E4002B"), inkFor("#FFFFFF"), inkFor("#FFE500")]).toEqual([LIGHT_INK, LIGHT_INK, DARK_INK, DARK_INK]);
  });
  it("finds a logo's colours, the most used first, without the see-through part", () => {
    const px = (rgba: number[], n: number) => Array.from({ length: n }, () => rgba).flat();
    const logo = [...px([0, 0, 0, 0], 500), ...px([228, 0, 43, 255], 60), ...px([230, 3, 45, 255], 5), ...px([18, 40, 90, 255], 30), ...px([90, 200, 10, 255], 1)];
    const found = mainColours(logo);
    expect(found).toHaveLength(2);
    expect(found[1]).toBe("#12285A");
    expect(mainColours(px([0, 0, 0, 0], 20))).toEqual([]);
  });
});
