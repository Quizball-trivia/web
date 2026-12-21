import { describe, expect, it } from "vitest";
import { answerTag, instantResult } from "../zoneMatch.instant";



describe("right or wrong the moment you tap", () => {
  it("is the function the server has (a pinned pair both suites check)", () => {
    expect([0, 1, 2, 3].map((i) => answerTag("pinned-salt", i))).toEqual([2250901053, 1478020425, 2855913458, 885611932]);
  });
  it("speaks only for its own question; without a check the server's word is awaited", () => {
    const check = { key: 7, salt: "pinned-salt", tag: 1478020425 };
    expect(instantResult(check, 7, 1)).toBe("correct");
    expect(instantResult(check, 7, 2)).toBe("wrong");
    expect(instantResult(check, 8, 1)).toBeUndefined();
    expect(instantResult(undefined, 7, 1)).toBeUndefined();
  });
});
