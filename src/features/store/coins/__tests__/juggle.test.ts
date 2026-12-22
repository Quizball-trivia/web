import { describe, expect, it } from "vitest";

import { HEAD_TOP } from "@/features/card-animations/moves";
import { AT_EASE, SHOWS, TAKE, showAt } from "../juggle";

const pack = { at: [-71, 498] as [number, number], scale: 2.2 };
const STEP = 1 / 120;

describe("the store card's juggling", () => {
  it.each(SHOWS.map((show, i) => [i, show] as const))("show %i keeps one unbroken ball and body, lap after lap", (_i, show) => {
    let last = showAt(0, show, pack, HEAD_TOP);
    expect(last.body.body.arms!.R.upper).toBeCloseTo(AT_EASE.body.arms!.R.upper);
    for (let t = STEP; t < 40; t += STEP) {
      const now = showAt(t, show, pack, HEAD_TOP);
      expect(Math.hypot(now.ball.x - last.ball.x, now.ball.y - last.ball.y), `ball at ${t.toFixed(2)} (${now.leg})`).toBeLessThan(40);
      expect(Math.abs(now.body.body.lean - last.body.body.lean), `lean at ${t.toFixed(2)} (${now.leg})`).toBeLessThan(8);
      last = now;
    }
  });

  it("leaves the ball on the pack until the hand is there", () => {
    const f = showAt(TAKE - 0.01, SHOWS[0]!, pack, HEAD_TOP);
    expect(f.ball).toMatchObject({ x: pack.at[0], y: pack.at[1], scale: pack.scale });
  });
});
