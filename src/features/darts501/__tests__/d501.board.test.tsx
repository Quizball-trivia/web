import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Dartboard, spot } from "../D501Board";
import type { Dart } from "../d501.view";

const dart = (id: number, verdict: Dart["verdict"]): Dart => ({ id, by: 0, text: "x", name: null, stat: null, verdict, before: 501, after: 501 });
const fromBull = (d: Dart) => Math.hypot(spot(d).x - 50, spot(d).y - 50);

describe("where a dart lands", () => {
  it("is the same spot every time for the same dart", () => {
    expect(spot(dart(12, "score"))).toEqual(spot(dart(12, "score")));
    expect(spot(dart(12, "score"))).not.toEqual(spot(dart(13, "score")));
  });

  it("puts a checkout in the bull, a score on the board and a miss off it", () => {
    for (let id = 1; id <= 40; id += 1) {
      expect(fromBull(dart(id, "checkout"))).toBeLessThan(3);
      expect(fromBull(dart(id, "score"))).toBeLessThan(40);
      expect(fromBull(dart(id, "miss"))).toBeGreaterThan(44);
      // A bust still hits the board, out by the double ring.
      expect(fromBull(dart(id, "bust"))).toBeLessThan(44);
    }
  });
});

describe("the dartboard", () => {
  it("draws one dart for each thrown dart, and none for a dart that ran out of time", () => {
    const { container } = render(<Dartboard darts={[dart(1, "score"), dart(2, "bust"), dart(3, "miss"), dart(4, "time"), dart(5, "checkout")]} />);
    const drawn = [...container.querySelectorAll("[data-d501-dart]")].map((el) => el.getAttribute("data-d501-dart"));
    expect(drawn).toEqual(["score", "bust", "miss", "checkout"]);
  });

  it("rings the spot a dart lands on, twice for a checkout, and not at all for a miss", () => {
    const rings = (verdict: Dart["verdict"]) => render(<Dartboard darts={[dart(1, verdict)]} />).container.querySelectorAll('[data-d501-dart] circle[fill="none"]').length;
    expect(rings("score")).toBe(1);
    expect(rings("bust")).toBe(1);
    expect(rings("checkout")).toBe(2);
    expect(rings("miss")).toBe(0);
  });
});
