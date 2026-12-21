import { describe, expect, it } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
import { renderHook } from "@testing-library/react";

import { LEGACY_BALL_IMAGE, ballImage, matchBallImage, setBallStyle, useMatchBallImage } from "../zoneMatch.ballSkin";

const SEASON_3 = process.env.NEXT_PUBLIC_SEASON_3 === "1";

describe("the match's 2D ball picture", () => {
  it("is the legacy brand ball off Season 3 and the toon picture on it", () => {
    expect(LEGACY_BALL_IMAGE).toBe("/assets/brand/ball.webp");
    expect(matchBallImage("classic", false)).toBe(LEGACY_BALL_IMAGE);
    expect(matchBallImage("classic", true)).toBe(ballImage("classic"));
    expect(matchBallImage("aztec86", true)).toBe(ballImage("aztec86"));
  });

  it.runIf(!SEASON_3)("flag off (outside dev): always the legacy ball, whatever design was equipped", () => {
    setBallStyle("aztec86");
    const { result } = renderHook(() => useMatchBallImage());
    expect(result.current).toBe(LEGACY_BALL_IMAGE);
    setBallStyle("classic");
  });

  it.runIf(SEASON_3)("flag on: your equipped design's toon picture", ({ onTestFinished }) => {
    const before = useAuthStore.getState();
    onTestFinished(() => useAuthStore.setState(before));
    useAuthStore.setState({ status: "authenticated", user: { id: "ball-test" } } as never);
    setBallStyle("aztec86");
    const { result } = renderHook(() => useMatchBallImage());
    expect(result.current).toBe(ballImage("aztec86"));
    setBallStyle("classic");
  });
});
