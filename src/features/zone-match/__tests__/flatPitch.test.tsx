import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render as mount } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PitchVisualizationProps } from "@/features/possession/components/pitch/pitch.types";
import type { MatchState } from "../zoneMatch.machine";
import { pointsAtReveal, pointsAtTap } from "../zoneMatch.points";
import { ZoneMatchShootout } from "../ZoneMatchShootout";
import { ZoneMatchStage } from "../ZoneMatchStage";
import { IDLE, SHOOTOUT_BATTLE_MS } from "../zoneMatch.machine";
import { LAB_ENTRIES } from "../zoneMatch.lab";
import { HIDDEN_ANSWER } from "../zoneMatch.view";

// A device without 3D: the match is drawn on the ranked quiz's 2D pitch.
const seen = vi.hoisted(() => ({ pitch: null as PitchVisualizationProps | null }));
vi.mock("@/lib/graphics/support3d", async (original) => ({ ...(await original<object>()), useSupports3D: () => false, supports3D: () => false }));
vi.mock("../ZoneMatchStage", async (original) => ({ ...(await original<object>()), McqPanel: () => <div data-zm-option-player="1" data-zm-option-opponent="1"><button data-mcq-option-index="1" /></div> }));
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

  it("the deciding kick stays on the pitch until the full-time screen", () => {
    const { container } = render(<ZoneMatchShootout state={{ ...IDLE, stage: "shootout", possession: { attacker: "player", zone: "centre" }, shootout: { opener: "player", kicks: [{ shooter: "player", result: "goal" }], step: "done", winner: "player", goal: "right" } } as never}
      now={0} player={seat("You")} opponent={seat("Them")} onQuit={noop} onAnswer={noop} />);
    expect(seen.pitch?.penaltyMode).toMatchObject({ result: "goal", phase: "result" });
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  const asked = (over: object) => ({ key: 1, startedAt: 0, deadline: 7_000, question: { id: "q", correctIndex: 1 }, answers: { player: null, opponent: null }, answeredAt: { player: null, opponent: null }, ...over }) as never;

  it("your points leave as you tap, theirs at the reveal, and a screen opened late plays none", async () => {
    const client = new QueryClient();
    const screen = (step: "mcq" | "battle", now: number, mcq: object) => <QueryClientProvider client={client}><ZoneMatchShootout state={{ ...IDLE, stage: "shootout", mcq: asked(mcq), advanceAt: 10_000, possession: { attacker: "player", zone: "centre" }, shootout: { opener: "player", kicks: [], step, winner: null, goal: "right" } } as never}
      now={now} player={seat("You")} opponent={seat("Them")} onQuit={noop} onAnswer={noop} /></QueryClientProvider>;
    const start = 10_000 - SHOOTOUT_BATTLE_MS;
    const live = mount(screen("mcq", 1_000, {}));
    live.container.insertAdjacentHTML("beforeend", '<i data-pitch-avatar="player"></i><i data-pitch-avatar="opponent"></i>');
    const flown = () => [...new Set(document.body.textContent!.match(/\+\d/g) ?? [])];
    expect(flown()).toEqual([]);
    // Online the right option stays hidden: the tap's own result is enough.
    await act(async () => live.rerender(screen("mcq", 1_500, { question: { id: "q", correctIndex: HIDDEN_ANSWER }, mine: "correct", answers: { player: 1, opponent: null }, answeredAt: { player: 1_500, opponent: null } })));
    expect(flown()).toEqual(["+6"]);
    const both = { answers: { player: 1, opponent: 1 }, answeredAt: { player: 1_560, opponent: 1_570 } };
    await act(async () => live.rerender(screen("battle", start + 1_000, both)));
    // (Yours may have landed and gone by now on a slow machine.)
    expect(flown()).toContain("+5");
    live.unmount();
    await act(async () => { mount(screen("battle", start + 1_000, both)); });
    expect(flown()).toEqual([]);
  });

  it("a match question shows no points: they are the penalties' only", async () => {
    const client = new QueryClient();
    const question = { ...LAB_ENTRIES.find((e) => e.id === "q-quick")!.question!.state(0, 0).mcq!, deadline: 7_000 };
    const screen = (now: number, mcq: object) => <QueryClientProvider client={client}>
      <ZoneMatchStage state={{ ...IDLE, stage: "play", duelNo: 1, battleStep: "mcq", advanceAt: 7_000, mcq: { ...question, ...mcq } } as MatchState} now={now} player={seat("You")} opponent={seat("Them")} muted onToggleMute={noop} onQuit={noop} onAnswer={noop} onGuess={noop}
        onChooseCard={noop} onLiveCard={noop} onReaction={noop} onHomeCategory={noop} onPickCategory={noop} />
    </QueryClientProvider>;
    const { container, rerender } = mount(screen(1_000, {}));
    container.insertAdjacentHTML("beforeend", '<i data-pitch-avatar="player"></i>');
    expect(document.body.textContent).not.toMatch(/\+\d/);
    await act(async () => rerender(screen(1_500, { answers: { player: 1, opponent: null }, answeredAt: { player: 1_500, opponent: null } })));
    expect(document.body.textContent).not.toMatch(/\+\d/);
  });

  it("the quicker right answer always has more, whatever your tap already showed", () => {
    const at = (player: number, opponent: number, right = [1, 1]) => asked({ answers: { player: right[0], opponent: right[1] }, answeredAt: { player, opponent } });
    const alone = (ms: number, answer = 1) => asked({ answers: { player: answer, opponent: null }, answeredAt: { player: ms, opponent: null } });
    expect([pointsAtTap(alone(300), false), pointsAtTap(alone(300), true), pointsAtTap(alone(6_900), false), pointsAtTap(alone(6_900), true), pointsAtTap(alone(300, 0), false), pointsAtTap(asked({}), false)]).toEqual([7, 6, 2, 1, 0, null]);
    expect(pointsAtReveal(at(3_200, 3_100), 5)).toEqual({ player: 5, opponent: 6 });
    expect(pointsAtReveal(at(3_100, 3_200), 5)).toEqual({ player: 5, opponent: 4 });
    expect(pointsAtReveal(at(300, 5_000), 7)).toEqual({ player: 7, opponent: 3 });
    expect(pointsAtReveal(at(3_100, 3_200, [0, 1]), 0)).toEqual({ player: 0, opponent: 5 });
    expect(pointsAtReveal(at(3_100, 3_200, [1, 0]), 5)).toEqual({ player: 5, opponent: 0 });
    // Your tap may have been shown before the news that they were first, or after a slower answer of theirs.
    for (let mine = 100; mine < 7_000; mine += 130) for (let theirs = 90; theirs < 7_000; theirs += 170) for (const second of [true, false]) {
      if (mine === theirs) continue;
      const end = pointsAtReveal(at(mine, theirs), pointsAtTap(alone(mine), second))!;
      expect(Math.sign(end.opponent! - end.player!)).toBe(Math.sign(mine - theirs));
      expect(Math.min(end.player!, end.opponent!)).toBeGreaterThanOrEqual(1);
      expect(Math.max(end.player!, end.opponent!)).toBeLessThanOrEqual(7);
    }
  });

  it("a tap the server never got takes its points back at the reveal", () => {
    const lost = asked({ answers: { player: null, opponent: 1 }, answeredAt: { player: null, opponent: 3_000 } });
    expect(pointsAtReveal(lost, 5)).toEqual({ player: null, opponent: 5 });
  });
});
