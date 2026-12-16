import { describe, expect, it } from "vitest";
import { ballAt, ballPath } from "../draft.match";
import { SEASON_PACE, isBigMatch, matchMs, type MatchResult, type RaceStep } from "../draft.rules";

describe("ballPath", () => {
  const goals = [{ minute: 12, mine: true }, { minute: 13, mine: false }, { minute: 90, mine: true }];
  it("crosses the right goal line once per goal, at about its minute, whatever the pace", () => {
    for (const beat of [6, 14, 22]) {
      const ins = ballPath("s", goals, beat).filter((p) => p.goal);
      expect(ins.map((p) => p.goal)).toEqual(["mine", "theirs", "mine"]);
      ins.forEach((p, i) => { expect(p.at - goals[i].minute).toBeGreaterThanOrEqual(0); expect(p.at - goals[i].minute).toBeLessThan(beat); expect(p.x > 1).toBe(goals[i].mine); });
    }
  });
  it("never goes back in time and is the same every time", () => {
    const path = ballPath("s", goals, 14);
    path.slice(1).forEach((p, i) => expect(p.at).toBeGreaterThan(path[i].at));
    expect(ballPath("s", goals, 14)).toEqual(path);
    expect(ballAt(path, 0)).toEqual({ x: 0.5, y: 0.5 });
  });
});

describe("isBigMatch", () => {
  const match = (name: string) => ({ gf: 0, ga: 1, opponent: { name } }) as unknown as MatchResult;
  const season = (leader: string, position: number) => ({ games: 10, matches: Array.from({ length: 10 }, () => match("Rivals")), race: Array.from({ length: 10 }, (): RaceStep => ({ position, gap: 2, leader })) });
  it("slows down for the last day and a second-half meeting with the title rival", () => {
    expect(isBigMatch(season("Someone", 1), 9)).toBe(true);
    expect(isBigMatch(season("Rivals", 2), 7)).toBe(true);
    expect(matchMs(season("Rivals", 2), 7)).toBe(SEASON_PACE.big);
  });
  it("keeps the rest quick", () => {
    expect(isBigMatch(season("Rivals", 2), 3)).toBe(false);
    expect(isBigMatch(season("Rivals", 9), 7)).toBe(false);
    expect(matchMs(season("Someone", 2), 7)).toBe(SEASON_PACE.match);
  });
});
