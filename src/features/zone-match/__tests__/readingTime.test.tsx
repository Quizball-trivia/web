import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LAB_ENTRIES } from "../zoneMatch.lab";
import { IDLE, MCQ_MS, MCQ_READ_MS, type MatchState } from "../zoneMatch.machine";
import { ZoneMatchShootout } from "../ZoneMatchShootout";
import { penaltyRound, ZoneMatchStage } from "../ZoneMatchStage";

vi.mock("@/lib/graphics/support3d", async (original) => ({ ...(await original<object>()), useSupports3D: () => false, supports3D: () => false }));
vi.mock("@/features/possession/components/PitchVisualization", () => ({ PitchVisualization: () => null }));

const seat = (name: string) => ({ name, avatarCustomization: null, rankPoints: null }) as never;
const noop = () => undefined;

describe.each(["play", "shootout"] as const)("a question's reading time (%s)", (stage) => {
  beforeEach(() => {
    window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop })) as never;
  });

  it("the question alone first, with a bar for its reading time and no clock; then the answers, and the clock runs", async () => {
    const mcq = LAB_ENTRIES.find((e) => e.id === "q-right")!.question!.state(0, 0).mcq!;
    const state = { ...IDLE, stage, duelNo: 1, battleStep: "mcq", advanceAt: MCQ_READ_MS + MCQ_MS, mcq, possession: { attacker: "player", zone: "centre" }, shootout: stage === "shootout" ? { opener: "player", kicks: [], step: "mcq", winner: null, goal: "right" } : null } as unknown as MatchState;
    const onAnswer = vi.fn();
    const client = new QueryClient();
    const at = (now: number) => <QueryClientProvider client={client}>{stage === "shootout"
      ? <ZoneMatchShootout state={state} now={now} player={seat("You")} opponent={seat("Them")} onQuit={noop} onAnswer={onAnswer} />
      : <ZoneMatchStage state={state} now={now} player={seat("You")} opponent={seat("Them")} muted onToggleMute={noop} onQuit={noop} onAnswer={onAnswer} onGuess={noop} onChooseCard={noop} onLiveCard={noop} onReaction={noop} onHomeCategory={noop} onPickCategory={noop} />}</QueryClientProvider>;
    const { container, rerender } = render(at(-20));
    const options = () => [...container.querySelectorAll<HTMLButtonElement>("[data-mcq-option-index]")];
    const clocks = () => screen.queryAllByText(/^0?[1-9]$/).map((el) => Number(el.textContent));

    for (const now of [-20, 1_000, MCQ_READ_MS - 1]) {
      await act(async () => rerender(at(now)));
      expect(options().map((o) => o.disabled)).toEqual([true, true, true, true]);
      expect(clocks()).toEqual([]);
      expect(container.querySelectorAll('[data-question-timer="reading"]')).toHaveLength(1);
      fireEvent.click(options()[1]);
    }
    expect(onAnswer).not.toHaveBeenCalled();

    await act(async () => rerender(at(MCQ_READ_MS + 1_500)));
    expect(options().map((o) => o.disabled)).toEqual([false, false, false, false]);
    expect(clocks()).toContain(6);
    fireEvent.click(options()[1]);
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });
});

it("a normal round shows the clock beside the category, red for the last three seconds until you answer", async () => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop })) as never;
  const mcq = LAB_ENTRIES.find((e) => e.id === "q-right")!.question!.state(0, 0).mcq!;
  const state = { ...IDLE, stage: "play", duelNo: 1, battleStep: "mcq", advanceAt: MCQ_READ_MS + MCQ_MS, mcq, possession: { attacker: "player", zone: "centre" } } as unknown as MatchState;
  const client = new QueryClient();
  const at = (now: number, patch: object = {}) => <QueryClientProvider client={client}><ZoneMatchStage state={{ ...state, ...patch } as MatchState} now={now} player={seat("You")} opponent={seat("Them")} muted onToggleMute={noop} onQuit={noop} onAnswer={noop} onGuess={noop} onChooseCard={noop} onLiveCard={noop} onReaction={noop} onHomeCategory={noop} onPickCategory={noop} /></QueryClientProvider>;
  const { container, rerender } = render(at(0));
  const clock = () => {
    const el = container.querySelector<HTMLElement>("[data-question-timer]")!;
    return [el.textContent, el.dataset.questionTimer];
  };
  expect(clock()[1]).toBe("reading");
  await act(async () => rerender(at(MCQ_READ_MS + MCQ_MS - 3_500)));
  expect(clock()).toEqual(["04", "running"]);
  await act(async () => rerender(at(MCQ_READ_MS + MCQ_MS - 2_500)));
  expect(clock()).toEqual(["03", "urgent"]);
  await act(async () => rerender(at(MCQ_READ_MS + MCQ_MS - 2_500, { mcq: { ...mcq, answers: { ...mcq.answers, player: 1 } } })));
  expect(clock()).toEqual(["03", "running"]);
  await act(async () => rerender(at(MCQ_READ_MS + MCQ_MS, { battleStep: "mcqReveal", advanceAt: MCQ_READ_MS + MCQ_MS + 3_000 })));
  expect(clock()).toEqual(["00", "running"]);
});

it("a penalty's card clock is over once the answers are revealed: it never counts up again", async () => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop })) as never;
  const mcq = LAB_ENTRIES.find((e) => e.id === "q-right")!.question!.state(0, 0).mcq!;
  const state = { ...IDLE, stage: "shootout", duelNo: 1, battleStep: "mcq", advanceAt: 1_800, mcq, possession: { attacker: "player", zone: "centre" }, shootout: { opener: "player", kicks: [], step: "battle", winner: null, goal: "right" } } as unknown as MatchState;
  const { container } = render(<QueryClientProvider client={new QueryClient()}><ZoneMatchShootout state={state} now={100} player={seat("You")} opponent={seat("Them")} onQuit={noop} onAnswer={noop} /></QueryClientProvider>);
  const card = container.querySelector("[data-zm-step-card]")!;
  expect(card.textContent).toContain("00");
  expect(card.textContent).not.toContain("02");
});

it.each([
  [0, "mcq", "Penalty 1/5"], [1, "mcq", "Penalty 1/5"], [2, "battle", "Penalty 2/5"], [9, "mcq", "Penalty 5/5"], [10, "mcq", "Penalty 6"], [11, "mcq", "Penalty 6"],
])("after %i kicks (%s) the card says %s, the round the top of the screen shows", (taken, step, label) => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop })) as never;
  const mcq = LAB_ENTRIES.find((e) => e.id === "q-right")!.question!.state(0, 0).mcq!;
  const kicks = Array.from({ length: taken }, (_, i) => ({ shooter: i % 2 ? "opponent" : "player", result: "goal", points: { player: 0, opponent: 0 } }));
  const state = { ...IDLE, stage: "shootout", duelNo: 1, battleStep: "mcq", advanceAt: 9_000, mcq, possession: { attacker: "player", zone: "centre" }, shootout: { opener: "player", kicks, step, winner: null, goal: "right" } } as unknown as MatchState;
  const { container } = render(<QueryClientProvider client={new QueryClient()}><ZoneMatchShootout state={state} now={100} player={seat("You")} opponent={seat("Them")} onQuit={noop} onAnswer={noop} /></QueryClientProvider>);
  expect(screen.getByText(label)).toBeTruthy();
  const top = container.textContent!.match(/(\d)\/5/)?.[1];
  if (taken < 10) expect(label).toContain(`${top}/5`);
});

it("the round stays while its kick is in the air", () => {
  const so = (length: number, step: string) => ({ kicks: Array(length).fill(null), step }) as never;
  expect([penaltyRound(so(1, "battle")), penaltyRound(so(2, "kick")), penaltyRound(so(2, "mcq"))]).toEqual([1, 1, 2]);
});

it("the extra question says why it is there while it is read, and keeps its name after", async () => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop })) as never;
  const mcq = LAB_ENTRIES.find((e) => e.id === "q-right")!.question!.state(0, 0).mcq!;
  const state = { ...IDLE, stage: "play", duelNo: 1, battleStep: "mcq", advanceAt: MCQ_READ_MS + MCQ_MS, mcq: { ...mcq, extra: true }, possession: { attacker: "player", zone: "centre" } } as unknown as MatchState;
  const client = new QueryClient();
  const at = (now: number, over: object = {}) => <QueryClientProvider client={client}><ZoneMatchStage state={{ ...state, ...over } as MatchState} now={now} player={seat("You")} opponent={seat("Them")} muted onToggleMute={noop} onQuit={noop} onAnswer={noop} onGuess={noop} onChooseCard={noop} onLiveCard={noop} onReaction={noop} onHomeCategory={noop} onPickCategory={noop} /></QueryClientProvider>;
  const { container, rerender } = render(at(0));
  expect(container.querySelector("[data-zm-one-more]")?.textContent).toContain("Nobody got it!");
  expect(container.querySelector("[data-zm-category-banner]")?.textContent).toContain("One more question");
  rerender(at(0, { mcq }));
  expect(container.querySelector("[data-zm-category-banner]")?.textContent).not.toContain("One more question");
});
