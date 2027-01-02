import { describe, expect, it } from "vitest";
import { CALLS, dealScenes, favourite, forgive, helped, markOf, rankOf, rightCall, SCENES, type Call, type Decision, type Scene } from "../refereeRules";

const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const deals = Array.from({ length: 400 }, (_, i) => dealScenes(seeded(i + 1)));
const at = (what: Record<string, unknown>): Scene => ({ id: 0, side: "red", ...what }) as Scene;

describe("referee rules", () => {
  it("deals ten scenes, with a call to make in each and one right one", () => {
    for (const scenes of deals) {
      expect(scenes).toHaveLength(SCENES);
      expect(new Set(scenes.map(({ kind }) => kind)).size).toBe(Object.keys(CALLS).length);
      for (const scene of scenes) expect(CALLS[scene.kind]).toContain(rightCall(scene));
    }
  });
  it("never deals a scene too close to see", () => {
    for (const scene of deals.flat()) {
      if (scene.kind === "offside") expect(Math.abs(scene.ahead)).toBeGreaterThan(0.14);
      if (scene.kind === "line") expect(Math.abs(scene.over)).toBeGreaterThan(0.05);
      if (scene.kind === "tackle" && scene.meets === "none") expect(scene.gap).toBeGreaterThan(0.17);
      if (scene.kind === "hand" && scene.hits === "arm") expect(scene.armOut).toBe(true);
    }
  });
  it("gives little to somebody who always presses the same button", () => {
    for (const button of [0, 1]) {
      const mean = deals.reduce((sum, scenes) => sum + markOf(scenes.map((scene) => ({ scene, call: CALLS[scene.kind][button]!, replay: false }))), 0) / deals.length;
      expect(mean).toBeLessThan(58);
    }
  });
  it("judges by the laws", () => {
    expect(rightCall(at({ kind: "offside", ahead: 0 }))).toBe("play");
    expect(rightCall(at({ kind: "line", over: 0 }))).toBe("noGoal");
    expect(rightCall(at({ kind: "tackle", meets: "none", gap: 0.3, falls: true }))).toBe("dive");
    expect(rightCall(at({ kind: "hand", armOut: true, hits: "chest" }))).toBe("play");
    expect(rightCall(at({ kind: "guest", who: "cat", takes: false }))).toBe("play");
  });
  it("knows whom a wrong call helps", () => {
    const cases: Array<[Record<string, unknown>, Call | null, "red" | "blue" | null]> = [
      [{ kind: "offside", ahead: 0.3 }, "play", "red"], [{ kind: "offside", ahead: -0.3 }, "offside", "blue"],
      [{ kind: "tackle", meets: "leg" }, "play", "blue"], [{ kind: "tackle", meets: "leg" }, "dive", "blue"], [{ kind: "tackle", meets: "ball" }, "penalty", "red"],
      [{ kind: "tackle", meets: "ball" }, "dive", "blue"], [{ kind: "tackle", meets: "none" }, "penalty", "red"], [{ kind: "tackle", meets: "none" }, "play", "red"],
      [{ kind: "line", over: 0.1 }, "noGoal", "blue"], [{ kind: "line", over: -0.1 }, "goal", "red"], [{ kind: "hand", armOut: true, hits: "arm" }, null, "blue"],
      [{ kind: "party", shirtOff: true }, "noCard", "red"], [{ kind: "party", shirtOff: false }, "card", "blue"], [{ kind: "guest", who: "cat", takes: true }, "play", null],
      [{ kind: "offside", ahead: -0.3 }, null, null], [{ kind: "party", shirtOff: false }, null, null], [{ kind: "line", over: 0.1 }, null, "blue"],
    ];
    for (const [scene, call, team] of cases) expect([scene, call, helped(at(scene), call)]).toEqual([scene, call, team]);
  });
  it("adds up the observer's mark", () => {
    const scene = at({ kind: "offside", ahead: 0.3 });
    const good: Decision = { scene, call: "offside", replay: false }, video = { ...good, replay: true }, bad: Decision = { scene, call: "play", replay: false };
    expect(markOf(Array(10).fill(good))).toBe(100);
    expect(markOf([...Array(8).fill(good), video, bad])).toBe(87);
    expect(markOf(forgive([...Array(8).fill(good), video, bad]))).toBe(97);
    expect(markOf(forgive([...Array(9).fill(good), { ...bad, replay: true }]))).toBe(97);
    expect(forgive([good, video])).toEqual([good, video]);
    expect(favourite(forgive([bad, good]))).toBeNull();
    expect(favourite([bad, good])).toBe("red");
    expect([100, 94, 70, 0].map(rankOf)).toEqual([0, 1, 2, 5]);
  });
});
