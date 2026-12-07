import { describe, expect, it } from "vitest";
import { checkoutWindow, judgeDart } from "../d501.rules";

describe("judgeDart", () => {
  it("scores, checks out from 0 to −10, busts past −10 and refuses over 180", () => {
    expect(judgeDart(501, 180)).toEqual({ verdict: "score", after: 321 });
    expect(judgeDart(40, 40)).toEqual({ verdict: "checkout", after: 0 });
    expect(judgeDart(40, 50)).toEqual({ verdict: "checkout", after: -10 });
    expect(judgeDart(40, 51)).toEqual({ verdict: "bust", after: 40 });
    expect(judgeDart(501, 181)).toEqual({ verdict: "over180", after: 501 });
    expect(judgeDart(501, null)).toEqual({ verdict: "miss", after: 501 });
  });
  it("scores bogey totals only without pro rules", () => {
    expect(judgeDart(501, 173).verdict).toBe("score");
    expect(judgeDart(501, 173, true)).toEqual({ verdict: "bogey", after: 501 });
  });
  it("names the checkout window, none above 180", () => {
    expect(checkoutWindow(63)).toEqual({ low: 63, high: 73 });
    expect(checkoutWindow(175)).toEqual({ low: 175, high: 180 });
    expect(checkoutWindow(181)).toBeNull();
  });
});
