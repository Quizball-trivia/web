import { afterEach, describe, expect, it, vi } from "vitest";
import { compactNumber } from "../compactNumber";

describe("compactNumber", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("writes Georgian as a runtime that knows Georgian does", () => {
    const icu = new Intl.NumberFormat("ka", { notation: "compact", maximumFractionDigits: 1 });
    for (let n = 0; n < 1_300_000; n += n < 20_000 ? 7 : 1_013) expect(compactNumber(n, "ka")).toBe(icu.format(n));
    for (const n of [999, 1_000, 1_050, 9_950, 99_999, 999_949, 999_950, 1_000_000]) expect(compactNumber(n, "ka")).toBe(icu.format(n));
  });

  it("does not ask the browser for Georgian (Chrome answers in English)", () => {
    vi.stubGlobal("Intl", { ...Intl, NumberFormat: vi.fn(() => { throw new Error("asked the browser"); }) });
    expect(compactNumber(7_600, "ka")).toBe("7,6\u00a0ათ.");
  });

  it("leaves the other languages as they were", () => {
    expect(compactNumber(7_600, "en")).toBe("7.6K");
    expect(compactNumber(7_600, "ru")).toBe("7,6\u00a0тыс.");
  });
});
