import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { D501ScoreStage } from "../D501Stage";
import { BOARD, FLIGHT_S, bouncePoint, cameraPush, dartLanding, flightPoint, stagedDarts, stickWobble } from "../d501.stage";
import type { Dart } from "../d501.view";

const dart = (id: number, verdict: Dart["verdict"], stat: number | null = 60): Dart => ({ id, by: 0, text: "x", name: null, stat, verdict, before: 501, after: 501 });
const radius = (d: Dart) => { const l = dartLanding(d)!; return Math.hypot(l.x, l.y); };

describe("where a dart lands on the 3D board", () => {
  it("is the same spot every time for the same dart", () => {
    expect(dartLanding(dart(12, "score"))).toEqual(dartLanding(dart(12, "score")));
    expect(dartLanding(dart(12, "score"))).not.toEqual(dartLanding(dart(13, "score")));
  });

  it("puts a checkout in the bull, a score inside the doubles, a bust on the wire and a miss in the surround", () => {
    for (let id = 1; id <= 60; id += 1) {
      expect(radius(dart(id, "checkout"))).toBeLessThan(BOARD.bull);
      expect(radius(dart(id, "score", id * 3))).toBeGreaterThan(BOARD.outerBull);
      expect(radius(dart(id, "score", id * 3))).toBeLessThan(BOARD.doubleIn);
      for (const verdict of ["bust", "over180", "bogey"] as const) {
        expect(radius(dart(id, verdict))).toBeGreaterThan(BOARD.double);
        expect(radius(dart(id, verdict))).toBeLessThan(BOARD.double + 0.03);
        expect(dartLanding(dart(id, verdict))!.fate).toBe("bounce");
      }
      const miss = dartLanding(dart(id, "miss", null))!;
      expect(miss.fate).toBe("wall");
      expect(Math.hypot(miss.x, miss.y)).toBeGreaterThan(1.1);
      expect(Math.hypot(miss.x, miss.y)).toBeLessThan(1.35);
      // Below and to the right, where the picture always shows the surround.
      expect(miss.x).toBeGreaterThan(0);
      expect(miss.y).toBeLessThan(0);
    }
  });

  it("lands a bigger number closer to the bull", () => {
    expect(radius(dart(5, "score", 170))).toBeLessThan(radius(dart(5, "score", 20)));
  });

  it("draws no dart for a turn that ran out of time or an answer that threw nothing", () => {
    for (const verdict of ["time", "repeat", "unknown", "uncovered", "ambiguous"] as const) expect(dartLanding(dart(1, verdict))).toBeNull();
    expect(stagedDarts([dart(1, "score"), dart(2, "time"), dart(3, "repeat"), dart(4, "miss", null)]).map((d) => d.id)).toEqual([1, 4]);
  });
});

describe("a throw", () => {
  const from = { x: 2, y: -1, z: 4 };
  const to = { x: 0.2, y: 0.3, z: 0 };
  it("leaves the hand and ends on the board, lifting in between", () => {
    const near = (p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    expect(near(flightPoint(0, from, to), from)).toBeLessThan(1e-9);
    expect(near(flightPoint(1, from, to), to)).toBeLessThan(1e-9);
    expect(near(flightPoint(2, from, to), to)).toBeLessThan(1e-9);
    expect(flightPoint(0.5, from, to).y).toBeGreaterThan((from.y + to.y) / 2);
  });

  it("swings for a moment after sticking, then is still", () => {
    expect(stickWobble(0)).toBe(0);
    expect(Math.max(...[0.02, 0.04, 0.06].map((t) => Math.abs(stickWobble(t))))).toBeGreaterThan(0.05);
    expect(Math.abs(stickWobble(1))).toBeLessThan(0.001);
  });

  it("drops a bounced dart off the board and out of sight", () => {
    expect(bouncePoint(0, to)).toEqual(to);
    const later = bouncePoint(0.9, to);
    expect(later.z).toBeGreaterThan(to.z);
    expect(later.y).toBeLessThan(-2);
  });

  it("leans the camera in with the dart and lets go again, holding a checkout longer", () => {
    expect(cameraPush(0, false)).toBe(0);
    expect(cameraPush(FLIGHT_S, false)).toBe(1);
    expect(cameraPush(FLIGHT_S + 1.2, false)).toBe(0);
    expect(cameraPush(FLIGHT_S + 1.2, true)).toBe(1);
    expect(cameraPush(FLIGHT_S + 3, true)).toBe(0);
    for (let t = 0; t < 4; t += 0.05) for (const out of [true, false]) { expect(cameraPush(t, out)).toBeGreaterThanOrEqual(0); expect(cameraPush(t, out)).toBeLessThanOrEqual(1); }
  });
});

describe("the score panel", () => {
  it("falls back to the flat board where 3D is not available", () => {
    const { container } = render(<D501ScoreStage locale="en" remaining={361} dartsUsed={1} maxDarts={10} darts={[dart(1, "score", 140)]} />);
    expect(container.querySelector("[data-d501-stage]")).toBeNull();
    expect(container.querySelector("[data-d501-dart]")).not.toBeNull();
    expect(container.querySelector("[data-d501-remaining]")).not.toBeNull();
  });
});
