import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LAB_ENTRIES } from "../zoneMatch.lab";
import { IDLE, LATE_ANSWER_MS, MCQ_MS, MCQ_READ_MS, type MatchState } from "../zoneMatch.machine";
import { newTrace, traceReason, traceWanted } from "../zoneMatch.answerTrace";
import { buildMirroredEvent } from "@/lib/analytics/first-party";
import { routeCapture } from "@/lib/analytics/posthog-capture-policy";
import { useAnswerTrace } from "../useAnswerTrace";
import { ZoneMatchStage } from "../ZoneMatchStage";

const trackEvent = vi.hoisted(() => vi.fn());
vi.mock("@/lib/posthog", async (original) => ({ ...(await original<object>()), trackEvent }));
vi.mock("@/lib/graphics/support3d", async (original) => ({ ...(await original<object>()), useSupports3D: () => false, supports3D: () => false }));
vi.mock("@/features/possession/components/PitchVisualization", () => ({ PitchVisualization: () => null }));

const seat = (name: string) => ({ name, avatarCustomization: null, rankPoints: null }) as never;
const noop = () => undefined;
const base = LAB_ENTRIES.find((e) => e.id === "q-right")!.question!.state(0, 0).mcq!;
const END = MCQ_READ_MS + MCQ_MS;
const matchOf = (patch: object = {}) => ({ ...IDLE, stage: "play", duelNo: 1, battleStep: "mcq", advanceAt: END + LATE_ANSWER_MS, mcq: base, possession: { attacker: "player", zone: "centre" }, ...patch }) as unknown as MatchState;

const settle = () => act(() => { vi.advanceTimersByTime(100); });
afterEach(() => vi.useRealTimers());
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  trackEvent.mockClear();
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop })) as never;
});

describe("a tap on an answer that used to be lost", () => {
  const setup = (now: number) => {
    const onAnswer = vi.fn();
    const client = new QueryClient();
    const at = (t: number, patch: object = {}) => <QueryClientProvider client={client}><ZoneMatchStage state={matchOf(patch)} now={t} player={seat("You")} opponent={seat("Them")} muted onToggleMute={noop} onQuit={noop} onAnswer={onAnswer} onGuess={noop} onChooseCard={noop} onLiveCard={noop} onReaction={noop} onHomeCategory={noop} onPickCategory={noop} /></QueryClientProvider>;
    const view = render(at(now));
    const options = () => [...view.container.querySelectorAll<HTMLButtonElement>("[data-mcq-option-index]")];
    return { onAnswer, options, go: (t: number, patch: object = {}) => act(async () => view.rerender(at(t, patch))) };
  };

  it("just after the clock reaches zero still goes out, as the server still takes it", () => {
    const { onAnswer, options } = setup(END + LATE_ANSWER_MS - 100);
    fireEvent.click(options()[1]);
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it("once the server takes no more, the answers are switched off", () => {
    const { onAnswer, options } = setup(END + LATE_ANSWER_MS + 100);
    expect(options().every((o) => o.disabled)).toBe(true);
    fireEvent.click(options()[1]);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("counts when the answer moved away before the release (the browser then sends no click)", () => {
    const { onAnswer, options } = setup(MCQ_READ_MS + 500);
    fireEvent.pointerDown(options()[2], { pointerId: 1, isPrimary: true, button: 0, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(document.body, { pointerId: 1, clientX: 52, clientY: 51 });
    settle();
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer.mock.calls[0][0]).toBe(2);
  });

  it("is judged once, by its own click, when there is one", () => {
    const { onAnswer, options } = setup(MCQ_READ_MS + 500);
    fireEvent.pointerDown(options()[2], { pointerId: 1, isPrimary: true, button: 0, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(options()[2], { pointerId: 1, clientX: 50, clientY: 50 });
    fireEvent.click(options()[2]);
    settle();
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it("follows its own finger: another one lifted beside it answers nothing and takes nothing away", () => {
    const { onAnswer, options } = setup(MCQ_READ_MS + 500);
    fireEvent.pointerDown(options()[2], { pointerId: 1, isPrimary: true, button: 0, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(document.body, { pointerId: 2, clientX: 52, clientY: 50 });
    settle();
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.pointerUp(document.body, { pointerId: 1, clientX: 50, clientY: 50 });
    settle();
    expect(onAnswer.mock.calls.map((c) => c[0])).toEqual([2]);
  });

  it("counts for the answer that was pressed when another one left the list before the release", async () => {
    const { onAnswer, options, go } = setup(MCQ_READ_MS + 500);
    fireEvent.pointerDown(options()[2], { pointerId: 1, isPrimary: true, button: 0, clientX: 50, clientY: 50 });
    await go(MCQ_READ_MS + 600, { mcq: { ...base, hidden: { player: [0], opponent: [] } } });
    fireEvent.pointerUp(document.body, { pointerId: 1, clientX: 50, clientY: 50 });
    settle();
    expect(onAnswer.mock.calls.map((c) => c[0])).toEqual([2]);
  });

  it("is not made by a scroll, a cancelled press, or a press before the answers open", async () => {
    const { onAnswer, options, go } = setup(MCQ_READ_MS + 500);
    fireEvent.pointerDown(options()[2], { pointerId: 1, isPrimary: true, button: 0, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(document.body, { pointerId: 1, clientX: 50, clientY: 120 });
    fireEvent.pointerDown(options()[2], { pointerId: 1, isPrimary: true, button: 0, clientX: 50, clientY: 50 });
    fireEvent.pointerCancel(document.body, { pointerId: 1 });
    fireEvent.pointerUp(document.body, { pointerId: 1, clientX: 50, clientY: 50 });
    await go(MCQ_READ_MS - 200);
    fireEvent.pointerDown(options()[2], { pointerId: 1, isPrimary: true, button: 0, clientX: 50, clientY: 50 });
    await go(MCQ_READ_MS + 20);
    fireEvent.pointerUp(document.body, { pointerId: 1, clientX: 50, clientY: 50 });
    settle();
    expect(onAnswer).not.toHaveBeenCalled();
  });
});

/** From the opening of the answers until the server takes none any more. */
const CLOSED = MCQ_MS + LATE_ANSWER_MS;

describe("how a missed answer is reported", () => {
  const trace = (patch: object) => ({ ...newTrace(1, 0, CLOSED, -2_000), ...patch });
  it.each([
    ["no_press", {}],
    ["pressed_early", { presses: 1, pressMs: -300, lastPressMs: -300 }],
    ["pressed_late", { presses: 1, pressMs: CLOSED + 100, lastPressMs: CLOSED + 100 }],
    ["pressed_late", { presses: 2, pressMs: -300, lastPressMs: CLOSED + 100 }],
    ["press_without_click", { presses: 1, pressMs: 2_000, lastPressMs: 2_000, pressedOpen: true }],
    ["click_ignored", { presses: 1, pressMs: 2_000, lastPressMs: 2_000, pressedOpen: true, clicks: 1, clickMs: 2_050 }],
    ["no_reply", { presses: 1, pressMs: 2_000, lastPressMs: 2_000, clicks: 1, clickMs: 2_050, sentMs: 2_051 }],
    ["refused", { presses: 1, pressMs: 2_000, lastPressMs: 2_000, clicks: 1, clickMs: 2_050, sentMs: 2_051, error: "rejected" }],
    ["server_error", { presses: 1, pressMs: 2_000, lastPressMs: 2_000, clicks: 1, clickMs: 2_050, sentMs: 2_051, error: "room_unavailable" }],
  ])("%s", (reason, patch) => expect(traceReason(trace(patch), false)).toBe(reason));

  it("every miss, an answer that had trouble, and only a few of the rest", () => {
    expect(traceWanted(trace({}), false, 0.9)).toBe(true);
    expect(traceWanted(trace({ retries: 1 }), true, 0.9)).toBe(true);
    expect(traceWanted(trace({}), true, 0.9)).toBe(false);
    expect(traceWanted(trace({}), true, 0.001)).toBe(true);
  });

  it("one report per question, when its outcome shows, with no question or answer text in it", () => {
    const now = { ms: 0 };
    const nowMs = () => now.ms;
    const { result, rerender } = renderHook(({ match }) => useAnswerTrace({ matchId: "m1", match, nowMs, error: null, refused: null }), { initialProps: { match: matchOf() } });
    now.ms = MCQ_READ_MS + 1_000;
    act(() => { result.current.sent(); result.current.resent(); });
    const done = matchOf({ battleStep: "mcqReveal", mcq: { ...base, answers: { player: null, opponent: 1 } } });
    rerender({ match: done });
    rerender({ match: done });
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent.mock.calls[0]).toMatchObject(["kickoff_answer_trace", { match_id: "m1", reason: "no_reply", answered: false, sent_ms: 1_000, retries: 1, open_ms: MCQ_MS + LATE_ANSWER_MS }]);
    expect(JSON.stringify(trackEvent.mock.calls[0])).not.toContain(base.question.id);
    // It reaches our own table, whole, and never the billed one.
    const [event, properties] = trackEvent.mock.calls[0];
    const routed = routeCapture({ uuid: "0b0e6f5e-0000-4000-8000-000000000001", event, properties: { distinct_id: "v1", ...properties }, timestamp: new Date() } as never);
    expect(routed.posthog).toBeNull();
    expect(buildMirroredEvent(routed.firstParty!)?.props).toMatchObject({ match_id: "m1", reason: "no_reply", sent_ms: 1_000, retries: 1 });
  });

  it("blames the answer only for its own refusal, or a fault of the room", () => {
    const reasonAfter = (error: string, refused: { type: string; key?: number } | null) => {
      trackEvent.mockClear();
      const start = { match: matchOf(), error: null as string | null, refused: null as { type: string; key?: number } | null };
      const { result, rerender, unmount } = renderHook((p: typeof start) => useAnswerTrace({ matchId: "m1", nowMs: () => 0, ...p }), { initialProps: start });
      act(() => result.current.sent());
      rerender({ ...start, error, refused });
      rerender({ match: matchOf({ battleStep: "mcqReveal" }), error, refused });
      unmount();
      return trackEvent.mock.calls[0][1].reason;
    };
    expect(reasonAfter("rejected", { type: "answer", key: base.key })).toBe("refused");
    expect(reasonAfter("rejected", { type: "ban" })).toBe("no_reply");
    expect(reasonAfter("rejected", { type: "answer", key: base.key - 1 })).toBe("no_reply");
    expect(reasonAfter("stale", null)).toBe("no_reply");
    expect(reasonAfter("room_unavailable", null)).toBe("server_error");
  });

  it("keeps a refusal that arrives together with the reveal", () => {
    const start = { match: matchOf(), error: null as string | null, refused: null as { type: string; key?: number } | null };
    const { result, rerender } = renderHook((p: typeof start) => useAnswerTrace({ matchId: "m1", nowMs: () => 0, ...p }), { initialProps: start });
    act(() => result.current.sent());
    rerender({ match: matchOf({ battleStep: "mcqReveal" }), error: "rejected", refused: { type: "answer", key: base.key } });
    expect(trackEvent.mock.calls[0][1]).toMatchObject({ reason: "refused", error: "rejected" });
  });

  it.each([
    ["during the reading time and after the close", [-300, CLOSED + 100], "pressed_late"],
    ["during the reading time and while open", [-300, 2_000], "press_without_click"],
    ["while open and after the close", [2_000, CLOSED + 100], "press_without_click"],
  ])("presses %s", (_, times, reason) => {
    const now = { ms: 0 };
    const option = document.createElement("button");
    option.setAttribute("data-mcq-option-index", "0");
    document.body.append(option);
    const { rerender } = renderHook(({ match }) => useAnswerTrace({ matchId: "m1", match, nowMs: () => now.ms, error: null, refused: null }), { initialProps: { match: matchOf() } });
    for (const ms of times) {
      now.ms = base.startedAt + ms;
      fireEvent.pointerDown(option, { clientX: 0, clientY: 0 });
    }
    rerender({ match: matchOf({ battleStep: "mcqReveal" }) });
    option.remove();
    expect(trackEvent.mock.calls[0][1]).toMatchObject({ presses: 2, reason });
  });

  it("a Second Ball's first miss counts as an answer that arrived", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    const { rerender } = renderHook(({ match }) => useAnswerTrace({ matchId: "m1", match, nowMs: () => 0, error: null, refused: null }), { initialProps: { match: matchOf() } });
    rerender({ match: matchOf({ battleStep: "mcqReveal", mcq: { ...base, firstMiss: { player: 3, opponent: null } } }) });
    expect(trackEvent).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it("says nothing about a question whose outcome was never seen", () => {
    const { rerender } = renderHook(({ match }) => useAnswerTrace({ matchId: "m1", match, nowMs: () => 0, error: null, refused: null }), { initialProps: { match: matchOf() } });
    rerender({ match: matchOf({ mcq: { ...base, key: base.key + 1 } }) });
    expect(trackEvent).not.toHaveBeenCalled();
  });
});
