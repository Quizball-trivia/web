import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render as mount } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PitchVisualizationProps } from "@/features/possession/components/pitch/pitch.types";
import type { MatchState } from "../zoneMatch.machine";
import { ZoneMatchShootout } from "../ZoneMatchShootout";
import { ZoneMatchStage } from "../ZoneMatchStage";
import { IDLE } from "../zoneMatch.machine";

// A device without 3D: the match is drawn on the ranked quiz's 2D pitch.
const seen = vi.hoisted(() => ({ pitch: null as PitchVisualizationProps | null }));
vi.mock("@/lib/graphics/support3d", async (original) => ({ ...(await original<object>()), useSupports3D: () => false, supports3D: () => false }));
vi.mock("@/features/possession/components/PitchVisualization", () => ({ PitchVisualization: (props: PitchVisualizationProps) => { seen.pitch = props; return <div data-pitch />; } }));

const seat = (name: string) => ({ name, avatarCustomization: null, rankPoints: null }) as never;
const noop = () => undefined;
const render = (ui: ReactElement) => mount(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
const stage = (over: Partial<MatchState>, opponentAnswered = false) => render(
  <ZoneMatchStage state={{ ...IDLE, stage: "play", duelNo: 1, ...over } as MatchState} now={0} player={seat("You")} opponent={seat("Them")} muted onToggleMute={noop} onQuit={noop} onAnswer={noop} onGuess={noop}
    onChooseCard={noop} onLiveCard={noop} onReaction={noop} onHomeCategory={noop} onPickCategory={noop} opponentAnswered={opponentAnswered} />);

describe("Kick Off on the 2D pitch", () => {
  beforeEach(() => {
    seen.pitch = null;
    window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop })) as never;
  });

  it.each([["player", "right", true], ["opponent", "left", false]] as const)("a goal stolen by the %s goes into the other side's net", (scorer, targetGoal, mine) => {
    const victim = scorer === "player" ? "opponent" : "player";
    stage({ battleStep: "outcome", outcomeFrom: { attacker: victim, zone: "own" as never }, outcome: { kind: "goal", scorer, stolen: true, next: { attacker: victim, zone: "centre" }, roundOver: true }, possession: { attacker: victim, zone: "centre" } });
    expect(seen.pitch?.targetGoal).toBe(targetGoal);
    expect(seen.pitch?.shotMode).toMatchObject({ result: "goal", isPlayerAttacker: mine });
  });

  it.each([["goal", "goal"], ["saved", "saved"], ["missed", "miss"]] as const)("a penalty %s is drawn as %s", (result, drawn) => {
    render(<ZoneMatchShootout state={{ ...IDLE, stage: "shootout", possession: { attacker: "player", zone: "centre" }, shootout: { opener: "player", kicks: [{ shooter: "player", result }], step: "kick", winner: null, goal: "right" } } as never}
      now={0} player={seat("You")} opponent={seat("Them")} onQuit={noop} onAnswer={noop} />);
    expect(seen.pitch?.penaltyMode).toEqual({ isPlayerShooter: true, result: drawn, phase: "result" });
    expect(seen.pitch?.targetGoal).toBe("right");
  });
});
