import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { IDLE, LATE_ANSWER_MS, type MatchState } from "../zoneMatch.machine";
import { NumericPanel, stepSecondsLeft } from "../ZoneMatchStage";
import { sceneState } from "../ZoneMatchShootout";
import { directorInput } from "../ZoneMatch3D";
import type { CardFx } from "../zoneMatch3d.fx";
import { resolveBattle, type Possession } from "../zoneMatch.rules";

const NO_FX: Pick<CardFx, "results" | "gloves" | "goldenBoot"> = { results: [], gloves: { player: false, opponent: false }, goldenBoot: null };

describe("the step clock", () => {
  const mcq = { startedAt: 2_000, deadline: 9_000 };
  const at = (over: object, now: number) => stepSecondsLeft({ ...IDLE, stage: "play", ...over } as unknown as MatchState, now);

  it("starts at the question's own seconds, whatever time the server adds for late answers", () => {
    expect(at({ battleStep: "mcq", mcq, advanceAt: 9_000 + LATE_ANSWER_MS }, 0)).toBe(7);
    expect(at({ battleStep: "mcq", mcq, advanceAt: 9_000 + LATE_ANSWER_MS }, 9_100)).toBe(0);
  });

  it("does not jump down when both have answered", () => {
    expect(at({ battleStep: "mcq", mcq, advanceAt: 4_600 }, 4_000)).toBe(5);
    expect(at({ battleStep: "numeric", numeric: { startedAt: 0, deadline: 15_000 }, advanceAt: 4_600 }, 4_000)).toBe(11);
  });

  it("still counts every other step to its end", () => {
    expect(at({ battleStep: "category", advanceAt: 8_000 }, 3_500)).toBe(5);
  });
});

it("the number question says the other side has locked in while their guess stays hidden", () => {
  const numeric = { key: 1, startedAt: 0, deadline: 15_000, result: null, question: { id: "n", prompt: { en: "How many?" }, unit: { en: "" }, value: 0, step: 1, precision: 0 }, guesses: { player: { value: null, lockedAtMs: null }, opponent: { value: null, lockedAtMs: 900 } } } as never;
  const panel = (guessed: boolean) => <NumericPanel numeric={numeric} dark={false} seats={{ player: { name: "Me", avatarCustomization: null }, opponent: { name: "Rival", avatarCustomization: null } }} opponentGuessed={guessed} onGuess={vi.fn()} />;
  const { rerender } = render(panel(false));
  expect(screen.getAllByText(/thinking/i)).toHaveLength(2);
  rerender(panel(true));
  expect(screen.getAllByText(/thinking/i)).toHaveLength(1);
});

describe("the penalties' countdown", () => {
  const from: Possession = { attacker: "player", zone: "centre" };
  const outcome = resolveBattle(from, "opponent");
  const state = { ...IDLE, stage: "shootout", battleStep: "outcome", outcome, outcomeFrom: from, possession: outcome.next, shootout: { opener: "opponent", kicks: [], step: "intro", winner: null, goal: "right" } } as unknown as MatchState;

  it.each([[true, "player"], [false, "opponent"]] as const)("never plays the match's last scene again (swapped: %s)", (swap, slot) => {
    const input = directorInput(sceneState(state, swap), NO_FX);
    expect(input.mode).toBe("idle");
    expect(input.possession).toEqual({ attacker: slot, zone: "opponent" });
  });

  it("a kick still plays", () => {
    expect(directorInput(sceneState({ ...state, shootout: { ...state.shootout!, step: "kick" } }, false), NO_FX).mode).toBe("outcome");
  });
});
